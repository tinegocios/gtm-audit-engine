"""Manual code-only update: Cloud Build fetches the pinned source from GitHub."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.request

PROJECT = "click-ai-devfest-20261209"
REGION = "us-central1"
SERVICE = "click-ai"
REPOSITORY = "https://github.com/tinegocios/gtm-audit-engine.git"
INITIAL_REVISION = "click-ai-00002-zhk"
INITIAL_COMMIT = "57f2e4c1ded10be2eeac70a88e3624031fe13463"


def run(args, cwd=None):
    return subprocess.run(args, cwd=cwd, check=True, text=True, capture_output=True).stdout.strip()


def cloud(*args):
    return run(["gcloud", "--project=" + PROJECT, "--quiet", *args])


def service():
    return json.loads(cloud("run", "services", "describe", SERVICE, "--region=" + REGION, "--format=json"))


def serving_revision(description):
    active = [row for row in description["status"].get("traffic", []) if row.get("percent", 0) > 0]
    if len(active) != 1 or active[0]["percent"] != 100 or not active[0].get("revisionName"):
        raise RuntimeError("Se requiere una única revisión con 100% del tráfico; revisar el reparto antes de actualizar.")
    return active[0]["revisionName"]


def database_changes(paths):
    return [path for path in paths if path == "prisma/schema.prisma" or path.startswith("prisma/migrations/")]


def build_args(commit, image):
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Se requiere un SHA completo para fijar el origen del build.")
    return ["builds", "submit", REPOSITORY, "--git-source-revision=" + commit,
            "--tag=" + image, "--region=" + REGION,
            "--default-buckets-behavior=regional-user-owned-bucket", "--suppress-logs", "--format=json"]


def health(url):
    with urllib.request.urlopen(url.rstrip("/") + "/api/health", timeout=45) as response:
        result = json.load(response)
    if result.get("status") != "ok" or result.get("database") != "connected":
        raise RuntimeError("La comprobación de salud no confirmó aplicación y base conectadas.")
    return result


def promote(candidate, previous, url):
    # A concurrent deploy must never be silently overwritten.
    if serving_revision(service()) != previous:
        raise RuntimeError("El tráfico cambió durante la compilación; se conserva esa publicación y se detiene esta actualización.")
    try:
        cloud("run", "services", "update-traffic", SERVICE, "--region=" + REGION,
              "--to-revisions=" + candidate + "=100")
        return health(url)
    except BaseException:
        # This flow has not run migrations; rolling traffic back is sufficient.
        cloud("run", "services", "update-traffic", SERVICE, "--region=" + REGION,
              "--to-revisions=" + previous + "=100")
        print("Tráfico restaurado a " + previous, flush=True)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Consultar y validar sin compilar ni desplegar")
    args = parser.parse_args()
    before = service()
    previous = serving_revision(before)
    revision = json.loads(cloud("run", "revisions", "describe", previous, "--region=" + REGION, "--format=json"))
    baseline = revision.get("metadata", {}).get("labels", {}).get("source-commit")
    if not baseline and previous == INITIAL_REVISION:
        baseline = INITIAL_COMMIT
    if not baseline or not re.fullmatch(r"[0-9a-f]{40}", baseline):
        raise RuntimeError("La revisión activa no tiene un commit de origen conocido; documentarlo antes de actualizar.")

    # Clone only to inspect history and schema. Its files are NEVER submitted as source.
    with tempfile.TemporaryDirectory(prefix="gtm-repo-check-") as temp:
        checkout = Path(temp) / "repo"
        run(["git", "clone", "--no-checkout", "--single-branch", "--branch", "main", REPOSITORY, str(checkout)])
        commit = run(["git", "rev-parse", "refs/remotes/origin/main"], cwd=checkout)
        paths = run(["git", "diff", "--name-only", baseline, commit, "--", "prisma/"], cwd=checkout).splitlines()
        changes = database_changes(paths)
        if changes:
            raise RuntimeError("Se detectaron cambios de base de datos. Este flujo solo actualiza código: " + ", ".join(changes))
        start = run(["git", "show", commit + ":deploy/start.sh"], cwd=checkout)
        if 'SKIP_DATABASE_SETUP' not in start:
            raise RuntimeError("El commit remoto todavía no permite omitir migraciones y seed al arrancar.")

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    image = f"{REGION}-docker.pkg.dev/{PROJECT}/click-ai/web:git-{commit}-{stamp}"
    plan = {"repository": REPOSITORY, "branch": "main", "commit": commit,
            "previousRevision": previous, "image": image,
            "databaseChanges": [], "source": "GitHub directo en Cloud Build"}
    print(json.dumps(plan, ensure_ascii=False, indent=2), flush=True)
    if args.check:
        print("Comprobación terminada. No se ha compilado ni desplegado.")
        return

    print("Compilando desde GitHub...", flush=True)
    build = json.loads(cloud(*build_args(commit, image)))
    if build.get("status") != "SUCCESS":
        raise RuntimeError("La compilación no terminó en SUCCESS.")
    tag = "repo-" + commit[:12]
    print("Creando revisión sin tráfico público principal...", flush=True)
    cloud("run", "deploy", SERVICE, "--region=" + REGION, "--image=" + image,
          "--no-traffic", "--tag=" + tag,
          "--update-labels=source-commit=" + commit,
          "--update-env-vars=SKIP_DATABASE_SETUP=1")
    after = service()
    matches = [row for row in after["status"].get("traffic", []) if row.get("tag") == tag]
    if len(matches) != 1 or not matches[0].get("url") or not matches[0].get("revisionName"):
        raise RuntimeError("No se encontró la revisión candidata; el tráfico principal no se modifica.")
    candidate = matches[0]
    health(candidate["url"])
    print("Candidata saludable; cambiando tráfico...", flush=True)
    checked = promote(candidate["revisionName"], previous, after["status"]["url"])
    result = {**plan, "revision": candidate["revisionName"], "url": after["status"]["url"],
              "buildId": build["id"], "health": checked,
              "rollbackCommand": f"gcloud run services update-traffic {SERVICE} --project={PROJECT} --region={REGION} --to-revisions={previous}=100"}
    folder = Path.home() / "click-ai-deploy" / "releases"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / (stamp + "-" + commit[:12] + ".json")).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print("ACTUALIZACIÓN COMPLETADA\n" + json.dumps(result, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        print("Falló una operación de git/gcloud; revisar su diagnóstico:")
        print((exc.stderr or exc.stdout or str(exc))[-5000:])
        raise SystemExit(1)
    except Exception as exc:
        print("ACTUALIZACIÓN DETENIDA: " + str(exc))
        raise SystemExit(1)
