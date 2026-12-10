"""Run from the application source directory in the authorized Cloud Shell."""
import json
import os
from pathlib import Path
import secrets
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

os.umask(0o077)
PROJECT = 'click-ai-devfest-20261209'
REGION = 'us-central1'
SERVICE = 'click-ai'
INSTANCE = 'click-ai-db'
HOME = Path.home() / 'click-ai-deploy'
PRIVATE = HOME / 'private'
PRIVATE.mkdir(parents=True, exist_ok=True)
REDACTIONS = []


def clean(text):
    for value in REDACTIONS:
        if value:
            text = text.replace(value, '[REDACTED]')
    return text


def call(arguments, check=True):
    result = subprocess.run(['gcloud', '--project='+PROJECT, '--quiet'] + arguments,
                            capture_output=True, text=True)
    if result.returncode and check:
        raise RuntimeError(clean((result.stderr or result.stdout)[-6000:]))
    return result


def step(name, arguments):
    print('PASO: '+name, flush=True)
    return call(arguments)


def private_value(name, create):
    path = PRIVATE / name
    if not path.exists():
        path.write_text(create())
    path.chmod(0o600)
    value = path.read_text().strip()
    if not value:
        raise RuntimeError('Falta un secreto requerido: '+name)
    REDACTIONS.append(value)
    return value


def ensure_account(name):
    email = name+'@'+PROJECT+'.iam.gserviceaccount.com'
    if call(['iam','service-accounts','describe',email], check=False).returncode:
        step('Crear identidad '+name, ['iam','service-accounts','create',name,'--display-name='+name])
    return email


def ensure_secret(name, file):
    exists = call(['secrets','describe',name], check=False).returncode == 0
    if exists:
        step('Guardar versión de '+name, ['secrets','versions','add',name,'--data-file='+str(file)])
    else:
        step('Guardar '+name, ['secrets','create',name,'--replication-policy=automatic','--data-file='+str(file)])


def request(path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(path, data=data, headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req, timeout=120) as response:
        return json.load(response)


def main():
    key_source = HOME / 'gemini-key'
    if not key_source.exists() or not key_source.read_text().strip():
        raise RuntimeError('Falta la clave existente de Google en el archivo privado de Cloud Shell.')
    REDACTIONS.append(key_source.read_text().strip())
    number = call(['projects','describe',PROJECT,'--format=value(projectNumber)']).stdout.strip()
    runtime = ensure_account('click-ai-runtime')
    builder = number+'-compute@developer.gserviceaccount.com'
    step('Permisos de compilación en el proyecto dedicado', ['projects','add-iam-policy-binding',PROJECT,
         '--member=serviceAccount:'+builder,'--role=roles/cloudbuild.builds.builder','--condition=None'])
    step('Permiso de conexión a Cloud SQL', ['projects','add-iam-policy-binding',PROJECT,
         '--member=serviceAccount:'+runtime,'--role=roles/cloudsql.client','--condition=None'])

    if call(['artifacts','repositories','describe','click-ai','--location='+REGION], check=False).returncode:
        step('Crear repositorio de imágenes', ['artifacts','repositories','create','click-ai',
             '--repository-format=docker','--location='+REGION])

    password = private_value('postgres-password', lambda: secrets.token_urlsafe(36))
    private_value('session-secret', lambda: secrets.token_hex(48))
    flags = PRIVATE / 'sql-create.json'
    flags.write_text(json.dumps({'--root-password':password}))
    flags.chmod(0o600)
    if call(['sql','instances','describe',INSTANCE], check=False).returncode:
        step('Iniciar PostgreSQL pequeño (asíncrono)', ['sql','instances','create',INSTANCE,
             '--database-version=POSTGRES_16','--edition=ENTERPRISE','--tier=db-f1-micro',
             '--region='+REGION,'--availability-type=ZONAL','--storage-size=10',
             '--no-storage-auto-increase','--no-backup','--assign-ip',
             '--flags-file='+str(flags),'--async'])

    image = f'{REGION}-docker.pkg.dev/{PROJECT}/click-ai/web:'+time.strftime('%Y%m%d%H%M%S',time.gmtime())
    build_response = step('Construir imagen sin archivos .env (asíncrono)',
        ['builds','submit','.', '--tag='+image,'--region='+REGION,
         '--default-buckets-behavior=regional-user-owned-bucket',
         '--async','--format=json'])
    build = json.loads(build_response.stdout)
    build_id = build['id']
    (HOME/'build-id').write_text(build_id)
    print('BUILD_ID: '+build_id, flush=True)
    print('Esperando a Cloud Build y PostgreSQL...',flush=True)
    started = time.monotonic()
    last = None
    while time.monotonic()-started < 2700:
        build_state = call(['builds','describe',build_id,'--region='+REGION,'--format=value(status)']).stdout.strip()
        sql_state = call(['sql','instances','describe',INSTANCE,'--format=value(state)']).stdout.strip()
        state = (build_state, sql_state)
        if state != last:
            print('ESTADO: build='+build_state+'; postgres='+sql_state,flush=True)
            last = state
        if build_state in ('FAILURE','CANCELLED','TIMEOUT','EXPIRED','INTERNAL_ERROR'):
            raise RuntimeError('Cloud Build terminó en '+build_state+'; revisar el build '+build_id)
        if build_state == 'SUCCESS' and sql_state == 'RUNNABLE':
            break
        time.sleep(8)
    else:
        raise RuntimeError('La infraestructura no terminó dentro del plazo de despliegue.')

    connection = call(['sql','instances','describe',INSTANCE,'--format=value(connectionName)']).stdout.strip()
    if call(['sql','databases','describe','gtm_audit','--instance='+INSTANCE],check=False).returncode:
        step('Crear base de datos del proyecto', ['sql','databases','create','gtm_audit','--instance='+INSTANCE])
    database = PRIVATE/'database-url'
    database.write_text('postgresql://postgres:'+urllib.parse.quote(password,safe='')+'@localhost/gtm_audit?host=/cloudsql/'+connection)
    database.chmod(0o600)
    REDACTIONS.append(database.read_text())
    for name, file in [('click-ai-database',database),('click-ai-session',PRIVATE/'session-secret'),('click-ai-gemini',key_source)]:
        ensure_secret(name,file)
        step('Dar acceso al secreto '+name, ['secrets','add-iam-policy-binding',name,
             '--member=serviceAccount:'+runtime,'--role=roles/secretmanager.secretAccessor','--condition=None'])

    step('Publicar aplicación en Cloud Run', ['run','deploy',SERVICE,'--region='+REGION,
         '--image='+image,'--service-account='+runtime,'--allow-unauthenticated',
         '--port=8080','--cpu=1','--memory=1Gi','--concurrency=8','--timeout=600',
         '--min-instances=0','--max-instances=1','--no-cpu-throttling',
         '--execution-environment=gen2','--add-cloudsql-instances='+connection,
         '--set-env-vars=LLM_ENGINE=gemini,GEMINI_MODEL=gemma-4-26b-a4b-it,PAYMENT_MODE=mock,TANGEM_WALLET_ADDRESS=0x35906833317a9d43066c97Af8C78B147Bc4CDb22,TANGEM_CHAIN_ID=84532,TANGEM_RPC_URL=https://base-sepolia.api.onfinality.io/public',
         '--set-secrets=DATABASE_URL=click-ai-database:latest,SESSION_SECRET=click-ai-session:latest,GEMINI_API_KEY=click-ai-gemini:latest'])
    url = call(['run','services','describe',SERVICE,'--region='+REGION,'--format=value(status.url)']).stdout.strip()
    if not url.startswith('https://'):
        raise RuntimeError('Cloud Run no devolvió una URL HTTPS.')
    step('Registrar APP_URL real', ['run','services','update',SERVICE,'--region='+REGION,'--update-env-vars=APP_URL='+url])
    print('URL_PUBLICA: '+url,flush=True)
    health = request(url+'/api/health')
    print('HEALTH: '+json.dumps(health),flush=True)
    if health.get('database') != 'connected':
        raise RuntimeError('La base no respondió correctamente en el health check.')

    preview = request(url+'/api/preview', {'url':'https://example.com'})
    claim = request(url+'/api/previews/'+preview['id']+'/claim',
                    {'email':'cloud-check-'+str(int(time.time()))+'@example.test','name':'Verificación Cloud Gemma'})
    if claim.get('paymentMethod') != 'mock':
        raise RuntimeError('La comprobación solo está autorizada para pago simulado.')
    if not claim.get('alreadyPaid'):
        request(url+'/api/public/payments/'+claim['paymentId']+'/confirm',{})
    request(url+'/api/public/projects/'+claim['projectId']+'/analyze',{})
    started = time.monotonic()
    while time.monotonic()-started < 240:
        status = request(url+'/api/public/'+claim['publicToken']+'/status')['project']
        if status.get('reportReady'):
            break
        if status.get('runStatus') == 'failed':
            raise RuntimeError('La prueba de análisis terminó en failed.')
        time.sleep(4)
    else:
        raise RuntimeError('No se completó el reporte de prueba en la nube.')
    revision = call(['run','services','describe',SERVICE,'--region='+REGION,'--format=value(status.latestReadyRevisionName)']).stdout.strip()
    result = {'project':PROJECT,'region':REGION,'service':SERVICE,'url':url,'revision':revision,
              'cloudSql':connection,'image':image,'buildId':build_id,'health':health,'reportReady':True,
              'reportUrl':url+'/r/'+claim['publicToken'],'model':'gemma-4-26b-a4b-it'}
    (HOME/'deployment-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('DESPLIEGUE_COMPLETADO: '+json.dumps(result,ensure_ascii=False),flush=True)


try:
    main()
except Exception as exc:
    print('ERROR_DESPLIEGUE: '+clean(str(exc)),flush=True)
    raise SystemExit(1)
