import { useState, useEffect } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

// Definimos la forma de los datos para no tener errores
export interface Pizzeria {
  id: string;
  name: string;
  rating: number;
  address: string;
  position: google.maps.LatLngLiteral;
  photo: string;
}

export function usePizzaPlaces(position: oogle.maps.LatLngLiteral | null) {
  const [pizzerias, setPizzerias] = useState<Pizzeria[]>([]);
  const [loading, setLoading] = useState(false);
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib || !position || !position.lat) return;

    setLoading(true);
    
    // Creamos un mapa invisible para que el servicio de Places funcione correctamente
    const mapElement = document.createElement('div');
    const service = new placesLib.PlacesService(mapElement);

    const request: google.maps.places.PlaceSearchRequest = {
      location: position,
      radius: 5000, // 5km para cubrir todo Puerto Varas
      type: 'restaurant',
      keyword: 'pizza'
    };

    service.nearbySearch(request, (results, status) => {
      console.log("Status de búsqueda:", status); // Revisa esto en tu consola F12
      if (status === placesLib.PlacesServiceStatus.OK && results) {
        const formatted = results.map(place => ({
          id: place.place_id || Math.random().toString(),
          name: place.name || 'Pizzería',
          rating: place.rating || 0,
          address: place.vicinity || 'Dirección no disponible',
          position: place.geometry?.location?.toJSON() || position,
          photo: place.photos 
            ? place.photos[0].getUrl({ maxWidth: 400 }) 
            : 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=400'
        }));
        setPizzerias(formatted);
      } else {
        setPizzerias([]);
      }
      setLoading(false);
    });
  }, [placesLib, position]);

  return { pizzerias, loading };
}