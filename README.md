# 🍕 Pizza Radar

Una aplicación web moderna para encontrar pizzerías cercanas y trazar rutas hacia ellas, construida con **React**, **Vite**, **TypeScript** y **Google Maps Platform**.

## 🚀 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:
- [Node.js](https://nodejs.org/) (versión 18 o superior recomendada).

## 📥 Instalación

1.  **Clonar el repositorio** (o descargar el código):
    ```bash
    git clone <URL_DEL_REPOSITORIO>
    cd pizza-radar
    ```

2.  **Instalar dependencias**:
    ```bash
    npm install
    # o si usas pnpm
    pnpm install
    ```

## 🔑 Configuración de API Keys (Importante)

Para que el mapa, la búsqueda y las rutas funcionen, necesitas una **Google Maps API Key** válida configurada en Google Cloud Console.

### 1. Habilitar APIs
Tu API Key debe tener habilitadas las siguientes **3 APIs**:

1.  **Maps JavaScript API**: Para mostrar el mapa interactivo.
2.  **Places API (New)**: Para buscar "pizzerías" cercanas.
3.  **Directions API**: Para trazar la ruta (línea roja) desde tu ubicación.

### 2. Configurar Variables de Entorno
Crea un archivo llamado `.env` en la raíz del proyecto (basado en el ejemplo o desde cero) y añade tu clave:

```env
VITE_GOOGLE_MAPS_API_KEY=tu_api_key_aqui
```


## 🏃‍♂️ Ejecución

Para iniciar el servidor de desarrollo local:

```bash
npm run dev
```

Luego abre tu navegador en `http://localhost:5173`.

## 🛠️ Tecnologías

-   **Frontend**: React + TypeScript + Vite
-   **Estilos**: Tailwind CSS
-   **Mapas**: @vis.gl/react-google-maps
-   **Iconos**: Material Symbols & SVG Personalizados

## 📄 Estructura del Proyecto

-   `src/App.tsx`: Lógica principal (Mapa, Búsqueda, Rutas).
-   `src/components`: (Futuras expansiones) Componentes reutilizables.
