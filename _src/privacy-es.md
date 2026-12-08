---
title: Política de privacidad | TCG-T
out: privacy/es/index.html
lang: es
eyebrow: PRIVACY POLICY
heading: Política de privacidad
description: Cómo trata TCG-T (TCG Training) la información personal.
alt: /privacy/en/
altlabel: English (versión oficial)
updated: 2026-12-08
---
> Esta página es una traducción de referencia. Si hay diferencias entre esta traducción y la versión en inglés, prevalece la [versión en inglés](/privacy/en/).

Esta política explica cómo la aplicación móvil «TCG-T» (la «App») trata tu información.

---

## 1. Resumen

- **No hace falta registrar una cuenta.** Mientras uses la App sin iniciar sesión, no recopilamos tu nombre, tu dirección de correo ni tu número de teléfono.
- **Solo si inicias sesión con Apple o Google recibimos la dirección de correo de esa cuenta (o la dirección de reenvío que emite Apple si eliges «Ocultar mi correo electrónico») y un identificador.** Los usamos únicamente para conservar tu saldo de puntos y tus derechos de decoración entre dispositivos.
- **Las cartas, los mazos, la configuración de juego y las imágenes que creas se quedan en tu dispositivo.**
- Solo enviamos a servidores: **las imágenes que envías al relleno automático con IA o a la importación de partidas con IA**, **las cartas de un mazo que usas en una partida en línea (solo durante la partida)**, **el saldo de puntos y los registros relacionados**, **la información de la cuenta si inicias sesión** y **analíticas de uso opcionales**.
- La App muestra anuncios (Google AdMob). Puedes rechazar el uso de identificadores publicitarios desde los ajustes del sistema y la pantalla de consentimiento.

## 2. Qué recopilamos y para qué

### 2-1. Guardado solo en tu dispositivo (nunca se envía)

| Datos | Ejemplos |
|---|---|
| Configuración de juego | Atributos, estructura del mazo, diseño del tablero, reglas |
| Datos de cartas | Nombre de la carta, código, atributos, **imágenes de cartas** |
| Mazos | Composición, carta de portada, decoraciones como fundas |
| Estado del solitario | Disposición del tablero, número de turno, partidas guardadas |
| Ajustes de la App | Idioma, tema, número de columnas |

Se guardan en el almacenamiento y el área de archivos propios de la App en tu dispositivo.
**Al eliminar la App, se borran del dispositivo.**

### 2-2. Enviado a servidores

| Datos | Destinatario | Finalidad | Notas |
|---|---|---|---|
| Identificador de cuenta anónima (un ID aleatorio) | Nuestro servidor (Supabase) | Conservar el saldo de puntos y los derechos de decoración de cada usuario | No está vinculado a tu nombre |
| **Si inicias sesión:** dirección de correo e identificador de inicio de sesión (Apple / Google) | Nuestro servidor (Supabase) | Conservar el mismo saldo de puntos y derechos de decoración al cambiar de dispositivo o reinstalar | Iniciar sesión es opcional. No guardamos tu nombre |
| Historial de movimientos de puntos | Nuestro servidor | Calcular el saldo, evitar concesiones duplicadas o fraudulentas | Cantidad, motivo, fecha y hora |
| Registros de uso de la IA | Nuestro servidor | Aplicar límites de uso, controlar los costes de operación | Fecha y hora y volumen procesado (sin el contenido de imágenes ni resultados) |
| **Imágenes de cartas** | Anthropic, a través de nuestro servidor | Rellenar automáticamente el nombre, el código y los atributos de la carta (solo cuando tú lo inicias) | Nuestro servidor no las guarda |
| **Imágenes de resultados de partidas** (capturas de un historial de partidas o una imagen de resultados de un torneo) y los nombres de tus etiquetas de mazo de ese juego | Anthropic, a través de nuestro servidor | Importar partidas a tu registro de partidas (leer fechas, resultados, mazos, etc.; solo cuando tú lo inicias) | Nuestro servidor no las guarda. Si en la imagen aparece el nombre de un rival, no se lee ni se incluye en el resultado ni en tus registros |
| Derechos de decoración y su caducidad | Nuestro servidor | Registrar por qué cambiaste tus puntos | No se envían las imágenes en sí |
| Cartas de un mazo usado en una **partida en línea** (nombre, atributos, imágenes de cartas) | Nuestro servidor (Supabase) | Mostrar tus cartas en la pantalla de tu rival | Solo las ve tu rival. Se borran automáticamente al cerrar la mesa o cuando caduca (como máximo 3 horas) |
| **Si eliges «Compartir con todos»:** el nombre del juego, la configuración del tablero y el idioma de pantalla en el momento de compartir | Nuestro servidor (Supabase) | Permitir que otros usuarios encuentren e importen el tablero | Compartir es opcional y requiere iniciar sesión. **Lo ven todos los demás usuarios.** No se muestra tu nombre. No incluye imágenes de cartas ni los detalles de cada carta. Se borra cuando dejas de compartir |
| Registros en «Tableros de la comunidad»: tableros que importaste, denunciaste o cuyo autor ocultaste, y cupones de agradecimiento que recibiste por insignias | Nuestro servidor | Contar cada importación una sola vez por usuario, ajustar lo que se muestra y evitar recompensas duplicadas | Qué cuenta hizo qué con qué tablero, y cuándo |
| **Destino de las notificaciones (token push)**, sistema operativo del dispositivo, idioma de pantalla | Nuestro servidor (Supabase); Expo y Apple / Google para la entrega | Avisarte de novedades | Solo se guarda si permites las notificaciones. Se puede desactivar en Ajustes → «Avisarme de las novedades» |
| Registros de compra (producto y fecha) | RevenueCat | Verificar las compras dentro de la App y conceder puntos / Premium | No recibimos datos de pago como números de tarjeta |
| Identificador publicitario, información del dispositivo, ubicación aproximada (a partir de la IP) | Google | Mostrar y medir anuncios | Consulta la sección 3 |
| Analíticas de uso (pantallas vistas, número de usos de funciones) | PostHog | Entender y corregir problemas | Se pueden desactivar en los ajustes |

**La función de IA solo envía imágenes cuando tocas «Rellenar con IA» o «Importar desde imagen (IA)», y únicamente las que tú eliges.** La App nunca envía imágenes por su cuenta.

## 3. Publicidad

La App muestra anuncios a través de Google AdMob (no se muestran mientras haya un plan de pago activo).

- Para mostrar y medir anuncios, es posible que se envíen a Google tu **identificador publicitario (IDFA en iOS / ID de publicidad en Android), información del dispositivo y la ubicación aproximada basada en la dirección IP**.
- **En iOS, pedimos permiso de seguimiento en el primer inicio.** Si lo rechazas, no se usa el identificador (los anuncios siguen apareciendo, pero no se eligen en función de ti).
- **En el Espacio Económico Europeo y el Reino Unido pedimos tu consentimiento** antes de usar datos para publicidad. Si no das tu consentimiento, no los usamos. Puedes cambiar tu elección en cualquier momento en **Ajustes → Anuncios → Configuración de privacidad de anuncios**.
- Ver un vídeo con recompensa hasta el final te da puntos. Esto se confirma mediante una notificación de Google y se aplica en nuestro servidor.

Consulta también las políticas de Google sobre cómo trata Google estos datos.

## 4. Proveedores de servicios

Usamos los servicios siguientes y no compartimos tus datos más allá de estos fines.

| Proveedor | Uso |
|---|---|
| Supabase | Cuentas (anónimas / con sesión iniciada), registro de puntos, partidas en línea, funciones del servidor |
| Anthropic | Extracción de atributos a partir de imágenes de cartas y lectura de resultados de partidas a partir de imágenes (IA) |
| Google (AdMob) | Publicación y medición de anuncios, gestión del consentimiento |
| PostHog | Analíticas de uso |
| Apple / Google (tiendas de aplicaciones) | Procesamiento de pagos |
| Apple / Google (inicio de sesión) | Verificación de identidad si eliges iniciar sesión |
| RevenueCat | Verificación de compras dentro de la App |
| Expo | Entrega de notificaciones |
| Apple / Google (notificaciones; Google mediante Firebase Cloud Messaging) | Entrega de notificaciones |

Estos proveedores pueden tener servidores fuera de tu país.

## 5. Conservación

- Los datos de tu dispositivo se conservan hasta que los borres o elimines la App.
- El registro de puntos y los derechos de decoración de nuestro servidor se conservan **hasta que se elimine la cuenta**, porque determinan tu saldo y tus derechos.
- Los registros de uso de la IA solo se necesitan durante el periodo del límite de uso.
- **Las imágenes de cartas enviadas al relleno automático con IA solo se usan para procesarlas y no se guardan en nuestro servidor.**
- **Las imágenes enviadas a la importación de partidas también se usan solo para procesarlas y no se guardan en nuestro servidor.**
- Las cartas subidas para una partida en línea se borran automáticamente al cerrar la mesa o cuando caduca (como máximo 3 horas).
- La configuración de tablero que compartiste con todos se conserva hasta que dejes de compartirla o elimines la cuenta.
- Los destinos de notificación se conservan hasta que desactives las notificaciones o elimines la cuenta (los destinos que dejan de funcionar se desactivan).
- La información de la cuenta obtenida al iniciar sesión se conserva hasta que se elimine la cuenta.

## 6. Tus opciones

| Objetivo | Cómo |
|---|---|
| Dejar de enviar analíticas de uso | Ajustes → Privacidad → desactiva «Compartir datos de uso» |
| Rechazar el seguimiento publicitario (iOS) | Rechaza el aviso del primer inicio, o Ajustes del sistema → Privacidad y seguridad → Rastreo |
| Cambiar el consentimiento publicitario (EEE/Reino Unido) | Ajustes → Anuncios → Configuración de privacidad de anuncios |
| Retirar un tablero que compartiste | Juegos → «Compartir» en ese juego → «Compartir con todos» → «Dejar de compartir» |
| Dejar de recibir avisos de novedades | Desactiva Ajustes → «Avisarme de las novedades», o usa los ajustes de notificaciones del sistema |
| Borrar los datos de tu dispositivo | Borra los elementos en la App, o elimina la App |
| Eliminar tu cuenta y los datos del servidor (si iniciaste sesión) | Ajustes → Cuenta → «Eliminar la cuenta de TCG-T» |
| Solicitar la eliminación de otros datos del servidor | Contáctanos en la dirección de abajo |

**Nota:** mientras usas la App sin iniciar sesión, la cuenta se crea de forma anónima. **Si eliminas la App, el saldo de puntos y los derechos de decoración de esa cuenta no se pueden recuperar.** Iniciar sesión con Apple o Google te permite conservarlos.

## 7. Menores

La App no está dirigida a menores. Si eres padre, madre o tutor y te preocupa el uso que hace tu hijo o hija, contáctanos.

## 8. Seguridad

- Las comunicaciones están cifradas (HTTPS).
- Los datos del servidor están restringidos para que **solo tu propia cuenta pueda leerlos** (control de acceso por fila).
- Los puntos y los derechos solo los puede conceder el servidor, nunca la propia App.

## 9. Cambios en esta política

Si cambiamos esta política, publicaremos el texto actualizado y la fecha en esta página, y avisaremos de los cambios importantes dentro de la App.

## 10. Contacto

tcg.training.app@gmail.com

Las solicitudes para que te notifiquemos la finalidad del uso, o para revelar, corregir o dejar de usar los datos personales que conservamos, también se atienden en esta dirección.

## 11. Información del responsable

| Elemento | Detalle |
|---|---|
| Nombre comercial | AIyabane |
| Dirección | 2F-C Shibuya Dogenzaka Tokyu Building, 1-10-8 Dogenzaka, Shibuya-ku, Tokyo 150-0043, Japan |
| Contacto para asuntos de datos personales | tcg.training.app@gmail.com |

El nombre del representante se facilitará sin demora a quien lo solicite en el contacto indicado.

Publicado conforme al artículo 32 de la Ley de Protección de la Información Personal de Japón.
