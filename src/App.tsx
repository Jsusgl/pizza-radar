import React, { useState, useEffect, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, useMapsLibrary, useMap, InfoWindow } from '@vis.gl/react-google-maps';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// --- TIPOS ---
interface Pizzeria {
  id: string;
  name: string;
  rating: number;
  address: string;
  position: google.maps.LatLngLiteral;
  photo: string;
}

// --- ICONO DE PIZZA REDISEÑADO (Rebanada con Pepperoni) ---
const PizzaIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Masa/Borde */}
    <path d="M19.5 5.5C16.5 3 12 2 12 2C12 2 7.5 3 4.5 5.5C2 7.5 2 12 2 12L12 22L22 12C22 12 22 7.5 19.5 5.5Z" fill="#F59E0B" />
    {/* Queso */}
    <path d="M17.5 7.5C15.5 6 12 5.5 12 5.5C12 5.5 8.5 6 6.5 7.5C5 9 5 12 5 12L12 19L19 12C19 12 19 9 17.5 7.5Z" fill="#FDE047" />
    {/* Pepperonis */}
    <circle cx="12" cy="9" r="1.5" fill="#E63946" />
    <circle cx="9" cy="12" r="1.2" fill="#E63946" />
    <circle cx="15" cy="12" r="1.2" fill="#E63946" />
    <circle cx="12" cy="14" r="1" fill="#E63946" />
  </svg>
);

// --- COMPONENTE DE RUTAS ---
function Directions({ origin, destination }: { origin: google.maps.LatLngLiteral; destination: google.maps.LatLngLiteral }) {
  const map = useMap(); // Acceso al mapa
  const routesLibrary = useMapsLibrary('routes'); // Acceso a la librería de rutas
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService>(); // Servicio
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer>(); // Renderizador

  // 1. Inicializar servicios cuando la librería 'routes' esté lista
  useEffect(() => {
    if (!routesLibrary || !map) return;
    setDirectionsService(new routesLibrary.DirectionsService());
    const renderer = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#ef4444',
        strokeWeight: 6,
        strokeOpacity: 0.8
      }
    });
    setDirectionsRenderer(renderer);

    return () => {
      renderer.setMap(null); // Limpiar mapa al desmontar
    };
  }, [routesLibrary, map]);

  // 2. Calcular la ruta cuando cambian origen/destino
  useEffect(() => {
    if (!directionsService || !directionsRenderer) return;

    if (!origin || !destination) {
      directionsRenderer.setDirections({ routes: [] }); // Limpiar si no hay puntos
      return;
    }

    directionsService.route({
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
      provideRouteAlternatives: false,
    }).then((response) => {
      directionsRenderer.setDirections(response);
    }).catch((e) => {
      console.error("Error calculando ruta:", e);
      // Fallback visual o notificación podría ir aquí, pero como es un componente lógico
      // lo mejor es que el componente padre maneje el estado de error, 
      // o simplemente dejamos el log y el usuario usará el botón externo si falla.
      // Para esta iteración, alertaremos al usuario.
      alert("No se pudo trazar la ruta (Verifica que 'Directions API' esté habilitada en Google Cloud). Abriendo mapa externo...");
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`, '_blank');
    });

  }, [directionsService, directionsRenderer, origin, destination]);

  return null; // Este componente no renderiza nada visualmente por sí mismo en el DOM
}

function PizzaFinder() {
  const [position, setPosition] = useState<google.maps.LatLngLiteral>({ lat: -33.4489, lng: -70.6693 });
  const [pizzerias, setPizzerias] = useState<Pizzeria[]>([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedPizzeria, setSelectedPizzeria] = useState<Pizzeria | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [routeTo, setRouteTo] = useState<google.maps.LatLngLiteral | null>(null); // Estado para la ruta activa

  const map = useMap();
  const placesLib = useMapsLibrary('places');

  // 1. GPS Inicial
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPosition(newPos);
          if (map) map.panTo(newPos); // Mueve el mapa suavemente al inicio
          setGeoError(null);
        },
        (error) => {
          console.error("Error obteniendo ubicación:", error);
          setGeoError("No se detecta la ubicación");
        }
      );
    } else {
      setGeoError("Tu navegador no soporta geolocalización");
    }
  }, [map]);

  // 2. Búsqueda de Locales
  useEffect(() => {
    const fetchPizzerias = async () => {
      if (!placesLib || !map || !position) return;
      setLoading(true);
      try {
        const { Place, SearchNearbyRankPreference } = placesLib;
        const request = {
          fields: ['id', 'displayName', 'rating', 'location', 'shortFormattedAddress', 'photos'],
          locationRestriction: { center: position, radius: 5000 },
          includedTypes: ['pizza_restaurant'],
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.POPULARITY,
        };
        // @ts-ignore - La definición de tipos de Google Maps a veces es estricta con searchNearby
        const { places } = await Place.searchNearby(request);
        if (places) {
          setPizzerias(places.map((p: any) => ({
            id: p.id,
            name: p.displayName,
            rating: p.rating,
            address: p.shortFormattedAddress,
            position: p.location,
            photo: p.photos?.[0]?.getURI({ maxWidth: 200 }) || 'https://via.placeholder.com/200'
          })));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchPizzerias();
  }, [placesLib, map, position]);

  // 3. FUNCIÓN PARA MOVER EL MAPA (Interacción)
  const irALocal = useCallback((loc: google.maps.LatLngLiteral) => {
    if (!map) return;
    map.panTo(loc); // Mueve la cámara suavemente
    map.setZoom(17); // Hace zoom al local seleccionado
  }, [map]);

  const handleMarkerClick = (pizza: Pizzeria) => {
    setSelectedPizzeria(pizza);
    // Si cambiamos de pizzeria, quitamos la ruta anterior para evitar confusión visual
    if (routeTo && (routeTo.lat !== pizza.position.lat || routeTo.lng !== pizza.position.lng)) {
      setRouteTo(null);
    }
    irALocal(pizza.position);
    if (window.innerWidth < 768) {
      setSidebarOpen(false); // Cierra sidebar en móvil al seleccionar
    }
  };

  const handleCalculateRoute = () => {
    if (selectedPizzeria) {
      setRouteTo(selectedPizzeria.position);
      // Opcional: Cerrar el info window para ver la ruta limpia
      // setSelectedPizzeria(null);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans relative">

      {/* MENSAJE DE ERROR DE UBICACIÓN */}
      {geoError && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[60] animate-bounce">
          <div className="bg-red-600 text-white px-6 py-3 rounded-full shadow-2xl font-bold flex items-center gap-2">
            <span className="material-symbols-outlined">location_disabled</span>
            {geoError}
          </div>
        </div>
      )}

      {/* LOADING OVERLAY (PIZZA SPINNER) */}
      {loading && (
        <div className="absolute inset-0 z-[70] bg-white/60 backdrop-blur-sm flex items-center justify-center">
          <div className="flex flex-col items-center animate-pulse">
            <PizzaIcon className="w-24 h-24 text-red-600 animate-spin duration-3000" />
            <h2 className="mt-4 text-2xl font-black text-slate-800">BUSCANDO...</h2>
          </div>
        </div>
      )}

      {/* SIDEBAR IZQUIERDA (ABSOLUTE POSITIONING TO FIX WHITE BOX) */}
      <aside
        className={`
          absolute top-0 left-0 h-full bg-white border-r flex flex-col shadow-2xl z-50 transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          w-[85vw] md:w-[420px]
        `}
      >
        <div className="p-8 border-b space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-xl">
                <PizzaIcon className="w-8 h-8 text-red-600" />
              </div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tighter">PIZZA RADAR</h1>
            </div>

            {/* BOTÓN TOGGLE SIDEBAR (VISIBLE DENTRO DEL HEADER) */}
            <button
              onClick={() => setSidebarOpen(false)} // Cerrar sidebar
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              title="Ocultar menú"
            >
              <span className="material-symbols-outlined">menu_open</span>
            </button>
          </div>

          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input
              className="w-full pl-10 pr-4 py-3 bg-slate-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none transition-all placeholder:text-slate-400"
              placeholder="Busca tu pizzería..."
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 custom-scrollbar">
          {pizzerias.map((pizza) => (
            <div
              key={pizza.id}
              onClick={() => handleMarkerClick(pizza)}
              className={`
                flex gap-4 p-4 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all cursor-pointer border-2 group animate-in fade-in slide-in-from-left-4 duration-500
                ${selectedPizzeria?.id === pizza.id ? 'border-red-500 ring-2 ring-red-100' : 'border-transparent hover:border-red-500/20'}
              `}
            >
              <img src={pizza.photo} className="w-24 h-24 rounded-xl object-cover bg-slate-200" alt={pizza.name} />
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <h3 className="font-bold text-slate-800 text-lg leading-tight group-hover:text-red-600 transition-colors">{pizza.name}</h3>
                <div className="flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="text-sm font-bold">{pizza.rating || "Nuevo"}</span>
                </div>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2">{pizza.address}</p>
              </div>
            </div>
          ))}
          {pizzerias.length === 0 && !loading && (
            <div className="text-center p-8 text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2">sentiment_dissatisfied</span>
              <p>No se encontraron pizzerías cerca.</p>
            </div>
          )}
        </div>
      </aside>

      {/* MAPA DERECHA (FULLSCREEN) */}
      <main className="absolute inset-0 w-full h-full z-0">
        <Map
          defaultCenter={position}
          defaultZoom={14}
          mapId="DEMO_MAP_ID"
          disableDefaultUI={true}
          gestureHandling={'greedy'}
          onCenterChanged={() => { }}
          onClick={() => setSelectedPizzeria(null)}
        >
          {/* COMPONENTE DE RUTAS */}
          {routeTo && <Directions origin={position} destination={routeTo} />}

          <AdvancedMarker position={position}>
            <div className="relative flex h-6 w-6">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-6 w-6 bg-blue-600 border-2 border-white shadow-lg"></span>
            </div>
          </AdvancedMarker>

          {pizzerias.map((pizza) => (
            <AdvancedMarker
              key={pizza.id}
              position={pizza.position}
              onClick={() => handleMarkerClick(pizza)}
            >
              <div className="flex flex-col items-center group cursor-pointer transition-transform hover:scale-110">
                <div className="w-10 h-10 bg-red-500 text-white rounded-full border-2 border-white shadow-xl flex items-center justify-center group-hover:bg-slate-900 transition-colors">
                  <PizzaIcon className="w-6 h-6" />
                </div>
                {/* Triángulo indicador */}
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-red-500 group-hover:border-t-slate-900 transition-colors shadow-sm"></div>
              </div>
            </AdvancedMarker>
          ))}

          {selectedPizzeria && (
            <InfoWindow
              position={selectedPizzeria.position}
              onCloseClick={() => setSelectedPizzeria(null)}
              headerContent={<span className="font-bold text-slate-900">{selectedPizzeria.name}</span>}
              className="min-w-[250px]"
            >
              <div className="pt-2">
                <div className="flex gap-3 mb-3">
                  <img src={selectedPizzeria.photo} className="w-20 h-20 rounded-lg object-cover" />
                  <div className="flex-1">
                    <div className="flex items-center gap-1 text-amber-500 mb-1">
                      <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      <span className="text-xs font-bold text-slate-700">{selectedPizzeria.rating} / 5.0</span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-3">{selectedPizzeria.address}</p>
                  </div>
                </div>
                <button
                  onClick={handleCalculateRoute}
                  className="flex items-center justify-center gap-2 w-full bg-red-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-red-700 transition-colors shadow-md hover:shadow-lg active:scale-95"
                >
                  <span className="material-symbols-outlined text-lg">directions</span>
                  Cómo llegar
                </button>
              </div>
            </InfoWindow>
          )}

        </Map>

        {/* BOTÓN PARA ABRIR SIDEBAR (Visible SOLO cuando cerrado) */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="absolute top-4 left-4 z-40 bg-white p-3 rounded-full shadow-xl hover:bg-slate-50 transition-all border border-slate-200 group text-slate-700 hover:text-red-600 active:scale-95"
            title="Mostrar menú"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
        )}

        {/* BOTÓN FLOTANTE: MI UBICACIÓN */}
        <button
          onClick={() => irALocal(position)}
          title="Mi ubicación actual"
          className="absolute bottom-6 right-6 w-14 h-14 bg-white text-slate-700 rounded-full shadow-2xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 active:scale-95 transition-all z-30 group"
        >
          {/* Aseguramos que el icono sea visible usando material symbols correctamente cargados */}
          <span className="material-symbols-outlined text-2xl group-hover:text-red-600 transition-colors">my_location</span>
        </button>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <APIProvider apiKey={API_KEY}>
      <PizzaFinder />
    </APIProvider>
  );
}
