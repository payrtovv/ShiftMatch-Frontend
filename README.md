# ShiftMatch — Frontend

## Desarrollo local

```powershell
npm.cmd ci
npm.cmd run dev
```

API local: `http://localhost:8000/api`. Puedes cambiarla con `VITE_API_URL` en `.env.local`. Reinicia Vite después de cambiar variables.

## Desplegar en Netlify

Esta carpeta es un repositorio Git independiente. Sube su contenido a GitHub con `package.json` y `netlify.toml` en la raíz.

1. En Netlify importa ese repositorio. Deja vacío el directorio base: `netlify.toml` configura Node 24, build `npm run build` y carpeta publicada `dist`.
2. Configura `VITE_API_URL` en las variables del sitio, con alcance de build: `https://TU-BACKEND.onrender.com/api`. Nunca uses `localhost` para un frontend público que deba funcionar desde otras computadoras.
3. Compila y despliega. Si aún no tienes backend, puedes crear primero el sitio para obtener su URL, crear el backend y configurar esta variable antes del despliegue definitivo.
4. En Render configura `CORS_ALLOWED_ORIGINS` con la URL HTTPS exacta de este sitio, sin barra final.
5. Registra una cuenta, carga datos de ejemplo y prueba generación y resumen de habilidades.

La variable de la API queda incorporada al build: si cambia, vuelve a desplegar. No contiene secretos; es la dirección pública del backend. `public/_redirects` permite recargar `/empleados` y `/turnos` sin errores 404.

El archivo `.env.production.example` es una referencia y no se carga automáticamente. No publiques archivos `.env` con valores reales.

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Si unificas los dos repositorios en uno, configura `frontend` como directorio base en Netlify y adapta el directorio raíz del servicio y la ubicación del Blueprint en Render. Los archivos actuales están preparados para los repositorios separados que ya existen.
