# GymApp — Sistema de Gestión Integral para Gimnasios (`GYM_APP`)

Aplicación de escritorio **offline-first** construida con **Electron, React, Vite, Tailwind CSS v4 y SQLite (`better-sqlite3`)** para administrar la operación diaria de un gimnasio: socios, membresías, pagos, control de acceso por **NIP**, inventario y mantenimiento de máquinas, y gestión de administradores.

---

## Problema y Solución

Muchos gimnasios locales operan con hojas de cálculo o sistemas web que dejan de funcionar cuando falla el internet en recepción. **GymApp** resuelve esto ofreciendo una aplicación de escritorio rápida, empaquetable para Windows (instalador NSIS), con persistencia local en **SQLite** y flujos optimizados para mostrador:

- **Operación 100% local (Offline-First):** Base de datos SQLite integrada con claves foráneas activas y migraciones automáticas al iniciar la app.
- **Check-in instantáneo desde cualquier pantalla:** El recepcionista puede teclear el **NIP de 4 dígitos** de un socio desde cualquier vista (sin seleccionar campos) y la aplicación redirige automáticamente al módulo de Check-in.
- **Búsqueda global con `Ctrl + K`:** Acceso rápido a socios, membresías y módulos sin soltar el teclado.
- **Arquitectura segura en Electron:** Aislamiento de procesos mediante `contextBridge` e IPC (`preload.cjs`), separando completamente la interfaz React de las consultas a SQLite.

---

## Funcionalidades Principales

### Control de Acceso (Check-in por NIP)
- Registro de entrada de socios mediante NIP único de 4 dígitos (con generador y validador de unicidad).
- Captura global de teclado para agilizar la recepción.
- Vista en tiempo real de socios actualmente en el gimnasio, historial por usuario, filtrado por rango de fechas y estadísticas por periodo.

### Gestión de Socios y Membresías
- Alta, edición, activación/desactivación y búsqueda de socios (incluyendo contacto de emergencia y vigencia de membresía).
- Catálogo personalizable de planes de membresía (duración en días, precio y beneficios).
- Asignación, renovación y baja de membresías con cálculo automático de fechas de vigencia.
- Registro e historial de **pagos** por método de pago, usuario, rango de fechas y resumen diario de ingresos.

### Inventario y Mantenimiento de Máquinas
- Registro completo de equipo (marca, modelo, número de serie, categoría, ubicación y estado operativo).
- Administración de **categorías** (con etiquetas de color) y **ubicaciones/zonas** del gimnasio.
- Seguimiento de fecha de compra, último mantenimiento y próximo mantenimiento programado.

### Dashboard, Roles y Personalización
- Panel principal con métricas consolidadas de asistencias, ingresos y estado del gimnasio.
- Autenticación de administradores con roles, registro de último acceso y cambio de contraseña.
- Interfaz adaptable con **modo claro/oscuro** y sistema de notificaciones en pantalla.

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Escritorio & Empaquetado** | Electron `38`, `electron-builder` (NSIS para Windows) |
| **Frontend** | React `19`, React Router `7`, Vite `7`, Tailwind CSS `4`, Lucide React |
| **Base de Datos Local** | SQLite (`better-sqlite3`) con `PRAGMA foreign_keys = ON` |
| **Patrones de Arquitectura** | Singleton (`DatabaseManager`), Repository Pattern (`BaseRepository` + 6 repositorios), IPC Bridge (`contextBridge`) |

---

## Arquitectura del Proyecto

```text
GYM_APP/
├── electron/
│   ├── main.cjs                     # Proceso principal de Electron y handlers IPC
│   ├── preload.cjs                  # Puente seguro contextBridge (window.electron)
│   └── database/
│       ├── Database.cjs             # Singleton SQLite, esquema y migraciones automáticas
│       ├── BaseRepository.cjs       # Operaciones CRUD base reutilizables
│       ├── AdminRepository.cjs      # Autenticación y gestión de administradores
│       ├── UserRepository.cjs       # Socios, NIP y asignación/renovación de membresías
│       ├── MembershipRepository.cjs # Catálogo de planes y membresías
│       ├── CheckinRepository.cjs    # Control de asistencias y estadísticas
│       ├── PaymentRepository.cjs    # Historial de pagos y reportes financieros
│       └── MachineRepository.cjs    # Inventario, categorías, ubicaciones y mantenimiento
├── src/
│   ├── pages/                       # Vistas: Dashboard, Checkin, Users, Memberships, Machines, Admins, Settings, Login
│   ├── components/                  # Modales, tablas, tarjetas, Sidebar y GlobalSearch (Ctrl+K)
│   └── context/                     # AuthContext, ThemeContext, DarkModeContext, NotificationContext
├── database_structure.sql           # Referencia completa del esquema SQLite e índices
└── class_diagram.puml               # Diagrama de clases en PlantUML
```

### Modelo Relacional (SQLite)

```mermaid
erDiagram
    memberships ||--o{ users : asigna
    users ||--o{ checkins : registra
    users ||--o{ payments : realiza
    memberships ||--o{ payments : corresponde
    machine_categories ||--o{ machines : clasifica
    machine_locations ||--o{ machines : ubica
```

---

## Instalación y Ejecución Local

### Prerrequisitos
- **Node.js** 18+ y **npm**
- Herramientas de compilación nativa de C++ (requeridas por `better-sqlite3` en Windows/macOS/Linux)

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/EduardoVazquez1881/GYM_APP.git
cd GYM_APP
npm install
```

### 2. Ejecutar en modo desarrollo (Vite + Electron)

```bash
npm run electron:dev
```

> Al iniciar por primera vez, la aplicación crea automáticamente el archivo `gym_app.db` en el directorio `userData` del sistema operativo e inicializa todas las tablas y catálogos base.

### 3. Generar instalador de escritorio (Windows NSIS)

```bash
npm run electron:build
```

---

## Capturas de Pantalla

### Dashboard y Búsqueda Rápida (`Ctrl + K`)
<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/01-dashboard.png" alt="Dashboard principal de GymApp" /><br />
      <sub><b>Dashboard — Métricas, ingresos y distribución de membresías</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/02-busqueda-rapida.png" alt="Búsqueda rápida Ctrl+K en GymApp" /><br />
      <sub><b>Búsqueda rápida global (Ctrl + K)</b></sub>
    </td>
  </tr>
</table>

### Control de Acceso (Check-in por NIP)
<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/03-checkin-entrada.png" alt="Check-in por NIP aprobado" /><br />
      <sub><b>Check-in — Acceso aprobado y estado de vigencia</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/04-checkin-denegado.png" alt="Check-in por NIP denegado" /><br />
      <sub><b>Check-in — Validación de NIP no válido</b></sub>
    </td>
  </tr>
</table>

### Gestión de Socios y Membresías
<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/05-usuarios.png" alt="Gestión de usuarios y socios" /><br />
      <sub><b>Socios y control de vigencias</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/06-nuevo-usuario.png" alt="Registro de nuevo usuario" /><br />
      <sub><b>Alta de socio con generación de NIP y membresía</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/07-membresias.png" alt="Catálogo de membresías activas" /><br />
      <sub><b>Catálogo de planes y membresías</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/08-nueva-membresia.png" alt="Modal nueva membresía" /><br />
      <sub><b>Creación de paquetes de membresía</b></sub>
    </td>
  </tr>
</table>

### Usuarios del Sistema y Configuración (Temas y Respaldo Local)
<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/10-usuarios-sistema.png" alt="Usuarios del sistema y roles" /><br />
      <sub><b>Usuarios del Sistema y roles</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/11-config-temas.png" alt="Temas de la aplicación" /><br />
      <sub><b>Temas (Papel, Acero, Grafito, Pizarra)</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/12-config-datos.png" alt="Respaldo JSON y SQLite local" /><br />
      <sub><b>Exportación de respaldo JSON y SQLite</b></sub>
    </td>
  </tr>
</table>

---

## Autor

**Eduardo Vázquez** — Desarrollador de Software | Backend & Full Stack  
- Portafolio: [eduardovazquez.online](https://eduardovazquez.online)
- GitHub: [@EduardoVazquez1881](https://github.com/EduardoVazquez1881)
