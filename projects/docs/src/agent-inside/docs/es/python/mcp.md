---
title: Compartir herramientas entre el chat y MCP
sourceRevision: 6b1281777f63ad3a74e05c5c9d075289329778f71d5bb1a73c516dd6faa109ba
---

Permite que un asistente externo consulte la disponibilidad con la misma función de Python que usa el chat de la aplicación. El asistente aporta el modelo. El servidor utiliza el [SDK oficial de Python](https://github.com/modelcontextprotocol/python-sdk) para ofrecer Streamable HTTP sin estado. Para realizar cambios, [ofrece una acción versionada](#offer-a-change). La aplicación controla la [aprobación y la confirmación de la transacción](confirmation.md).

## Probar sin conexión

Usa CPython 3.12 o superior en Linux (x86_64, arm64), macOS arm64 o Windows x86_64. Desde la raíz del repositorio, ejecuta estos comandos.

```sh
# Desde la raíz del repositorio con Rust instalado
python -m pip install './sdk/python[mcp]'
python -I examples/python/shared.py
```

El [ejemplo](../../examples/python/shared.py) utiliza el cliente oficial de MCP en memoria. Tanto el chat como MCP imprimen `7 pm or 8 pm`. No se necesitan sockets ni claves de API. Para usar un modelo de Chat Completions en línea, instala `[chat,mcp]`.

## Compartir una regla de permisos

Vincula el restaurante al solicitante autenticado. Obtén la pertenencia actual al grupo y los ámbitos de la credencial de la capa de autenticación. Ningún valor procede de los argumentos del modelo ni de los metadatos de la solicitud MCP.

```python
from agent_inside import Agent, authorized_tools
from agent_inside.mcp import create_mcp_server

def tools_for(principal):
    def tables(guests: int) -> list[str]:
        """Find tables tonight"""
        if guests < 1:
            raise ValueError("Expected at least one guest")
        return principal.venue.find_tables(guests)

    return authorized_tools({tables: ["tables.read"]},
                            current=principal.permissions, scopes=principal.scopes)

def chat(model, principal):
    return Agent(model, tools=tools_for(principal))

app = create_mcp_server(
    "restaurant", allowed_hosts=["booking.example.com"],
    tools=lambda request: tools_for(request.state.user),
)
```

Ejecuta la aplicación ASGI devuelta con el protocolo de ciclo de vida activado. Protege `/mcp` con tu middleware de autenticación. En cada solicitud, verifica las credenciales y carga el usuario actual, el inquilino, los permisos y los ámbitos en `request.state.user`. Rechaza las solicitudes sin autenticar antes de enviarlas al controlador. En una aplicación montada, ejecuta `app.router.lifespan_context(app)` en el ciclo de vida de la aplicación principal.

## Comprobar qué puede ver quien llama

- `tools(request)` puede ser síncrona o asíncrona. Devuelve únicamente funciones autorizadas sin efectos secundarios. Una lista vacía oculta todas las lecturas. Tanto al enumerar como al invocar herramientas se vuelve a resolver el catálogo, incluso en llamadas por nombre.
- `authorized_tools` exige que cada permiso figure en ambas concesiones. Si el host ya filtra las funciones, devuelve directamente su lista. Mantén en el servicio las comprobaciones por objeto. Nunca registres controladores de escritura como lecturas.
- El cliente ve las cadenas de documentación, los esquemas de parámetros, los esquemas de salida declarados y el [resultado público](tools.md#select-public-fields). Selecciona los campos públicos en la consulta. El adaptador rechaza las entradas no válidas antes de invocar el controlador y mantiene en privado los detalles de sus excepciones.
- Las respuestas incluyen texto JSON y contenido estructurado. Las versiones anteriores del protocolo mantienen los registros en el nivel superior y encapsulan los valores que no son objetos bajo `result`. Con `PublicStock | None`, si falta un registro se devuelve `{"result": null}`. Comprueba [qué campos son públicos](tools.md#validate-a-read-result) antes de activar MCP. Los resultados tienen un límite de 1 MiB.
- Especifica en `allowed_hosts` los nombres de host HTTP con los puertos no estándar incluidos. Si es necesario, indica los orígenes de navegador de confianza en `allowed_origins`. El límite predeterminado es de 100 llamadas a herramientas por segundo y por instancia del servidor. Configura `max_calls_per_second` localmente y aplica cuotas distribuidas en la puerta de enlace.

## Ofrecer un cambio

Usa el mismo [agente y la misma vista previa](tools.md#preview-a-change) que en el chat. El servidor espera que el middleware autentique la solicitud y proporcione un identificador de operación de confianza, un diario y servicios específicos de la solicitud.

```python
from agent_inside.mcp import create_mcp_server

def booking_server(agent):
    def operation(request, name, args):
        ctx = request.state.booking
        return ctx.operation_id, ctx.journal

    return create_mcp_server(
        "booking", tools=agent, allowed_hosts=["booking.example.com"],
        context=lambda request: request.state.booking, operation=operation,
    )
```

Sin un mecanismo que resuelva `operation`, el adaptador oculta las escrituras. Solo admite acciones versionadas. Una llamada directa omite la inferencia del modelo. El mecanismo de resolución debe vincular un identificador de negocio estable y un diario persistente al inquilino autenticado, al usuario y a la operación prevista. Reutiliza ambos en los reintentos y nunca deduzcas la identidad de los argumentos del modelo. Mantén las operaciones pendientes en el transporte original. Una llamada distinta con el mismo identificador provoca un conflicto.

Si recibes `confirmation_required`, revisa el registro privado pendiente en la aplicación. Los clientes que admiten la solicitud de datos mediante formularios pueden pedir otra comprobación. Su respuesta no puede conceder la aprobación. Otros clientes pueden repetir la llamada con los mismos argumentos. La aplicación debe verificar y reclamar de forma atómica la [aprobación exacta](confirmation.md#resume-the-operation). Por MCP solo se transmite el estado. Si se pierde una respuesta, el servidor intenta conciliar el comprobante y una llamada posterior puede reanudar la conciliación. Ante `outcome_unknown`, conserva el identificador original y consulta el registro de negocio. Nunca inicies una segunda escritura. Ante `thread_conflict`, detente y comprueba la vinculación de la operación. Si se confirma `not_executed`, se necesita una operación nueva.

## Recursos y prompts

Pasa `title`, `description`, `website_url`, `icons` e `instructions` a `create_mcp_server` como información del servidor. Para una herramienta, usa `tool_metadata={"tables": {"title": "Table availability"}}`. Solo se permite añadir `title`, `icons` y `_meta` a las herramientas visibles.

Reutiliza las funciones de devolución de llamada asíncronas del SDK de MCP instalado para `on_list_resources`, `on_list_resource_templates`, `on_read_resource`, `on_list_prompts`, `on_get_prompt` y `on_completion`. Cada una recibe el contexto y los parámetros de la solicitud del SDK. Comprueba la identidad autenticada en cada función, incluso en las lecturas directas y las solicitudes de prompts. Los permisos de las herramientas no autorizan el acceso a recursos ni a prompts. Consulta el [servidor y el cliente sin conexión](../../examples/python/shared.py).
