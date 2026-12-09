const CONNECTION_STEP_TEMPLATES: Record<string, string[]> = {
  "Analytics": [
    "Crear cuenta en la herramienta.",
    "Generar snippet/API key desde el panel.",
    "Instalar el snippet en el sitio o conectar vía API/MCP.",
    "Verificar que los eventos lleguen en tiempo real.",
  ],
  "SEO/GEO": [
    "Conectar la propiedad del dominio (DNS o meta tag).",
    "Configurar keywords y competencia objetivo.",
    "Sincronizar datos de ranking y backlinks.",
    "Programar reporte semanal de posiciones.",
  ],
  "Conversación/mensajería": [
    "Configurar WhatsApp Business o inbox del canal.",
    "Definir mensajes automáticos de bienvenida y calificación.",
    "Conectar el canal a la plataforma de leads.",
    "Entrenar reglas de respuesta rápida.",
  ],
  "CRM": [
    "Crear cuenta y pipeline de ventas.",
    "Definir etapas y criterios de lead calificado.",
    "Conectar formularios y WhatsApp al CRM.",
    "Entrenar al equipo en registro de actividades.",
  ],
  "Marketing automation": [
    "Conectar fuentes de leads al flujo.",
    "Diseñar secuencia de nurturing (email/WhatsApp).",
    "Configurar triggers por comportamiento.",
    "Activar en modo borrador y revisar antes de enviar.",
  ],
  "Pagos/monetización": [
    "Crear cuenta de pagos y verificar KYC.",
    "Configurar productos/precios y webhooks.",
    "Probar checkout en modo sandbox.",
    "Conectar notificaciones de pago al CRM.",
  ],
  "Web/CMS": [
    "Identificar CMS actual o proponer stack nuevo.",
    "Configurar dominio y DNS.",
    "Publicar landing de conversión.",
    "Instalar analytics y píxel de conversión.",
  ],
  "Experimento": [
    "Definir hipótesis y métrica primaria.",
    "Configurar variante y control.",
    "Calcular tamaño de muestra necesario.",
    "Programar revisión de resultados.",
  ],
};

export function connectionStepsFor(category: string): string[] {
  return CONNECTION_STEP_TEMPLATES[category] ?? [
    "Crear cuenta en la herramienta.",
    "Generar credenciales/API key.",
    "Conectar con la plataforma.",
    "Verificar integración en modo prueba.",
  ];
}
