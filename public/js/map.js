import { html, useEffect, useRef, useState } from "/vendor/preact-htm.js";
import { CATEGORY_LABELS } from "./utils.js";

function getPinColor(category) {
  if (category === "cartao_postal" || category === "parque_tematico") return "#f59e0b";
  if (category === "praia_calma" || category === "piscina_oceanica") return "#1d4ed8";
  return "#0d9488";
}

function getPinSvgDataUrl(number, colorHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40"><path d="M16 1C7.716 1 1 7.716 1 16c0 10.5 15 23 15 23s15-12.5 15-23C31 7.716 24.284 1 16 1z" fill="${colorHex}" stroke="#ffffff" stroke-width="2"/><text x="16" y="20" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="700">${number}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createLeafletTeardropIcon(number, colorHex) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="38" viewBox="0 0 30 38">
      <path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 23 15 23s15-12.5 15-23C30 6.716 23.284 0 15 0z" fill="${colorHex}" stroke="#ffffff" stroke-width="2"/>
      <text x="15" y="19" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700">${number}</text>
    </svg>
  `;
  return window.L.divIcon({
    html: svg,
    className: "wanderlog-pin",
    iconSize: [30, 38],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
  });
}

function loadGoogleMaps(apiKey, onAuthFailure) {
  window.gm_authFailure = () => {
    if (onAuthFailure) onAuthFailure();
  };
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google);
  if (window.__gmapsLoadPromise) return window.__gmapsLoadPromise;

  window.__gmapsLoadPromise = new Promise((resolve, reject) => {
    const cbName = "__gmapsReady";
    window[cbName] = () => resolve(window.google);
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&callback=${cbName}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error("Erro ao baixar script do Google Maps"));
    document.head.appendChild(script);
  });

  return window.__gmapsLoadPromise;
}

export function TripMap({
  pois,
  selectedDayPois = null,
  googleMapsApiKey = "",
  height = "500px",
}) {
  const containerRef = useRef(null);
  const engineRef = useRef(null); // "google" | "leaflet"
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const layerRef = useRef(null);
  const tileRef = useRef(null);
  const boundsRef = useRef(null);
  const infoWindowRef = useRef(null);

  const [mapStyle, setMapStyle] = useState("clean"); // clean | satellite
  const [fallbackReason, setFallbackReason] = useState("");
  const [readyTick, setReadyTick] = useState(0);

  // Initialize Google Maps or Leaflet fallback
  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;

    function initLeaflet() {
      if (!containerRef.current || !window.L) return;
      engineRef.current = "leaflet";
      const map = window.L.map(containerRef.current, { zoomControl: false }).setView(
        [-33.8688, 151.2093],
        12,
      );
      window.L.control.zoom({ position: "bottomright" }).addTo(map);
      const tile = window.L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        { attribution: "&copy; Esri &copy; OpenStreetMap", maxZoom: 19 },
      ).addTo(map);
      const layer = window.L.layerGroup().addTo(map);
      mapRef.current = map;
      layerRef.current = layer;
      tileRef.current = tile;
      setReadyTick((t) => t + 1);
    }

    if (googleMapsApiKey) {
      loadGoogleMaps(googleMapsApiKey, () => {
        if (cancelled) return;
        markersRef.current = [];
        mapRef.current = null;
        if (containerRef.current) containerRef.current.innerHTML = "";
        setFallbackReason("Google Maps bloqueado (ative Maps JavaScript API / Faturamento no Cloud)");
        initLeaflet();
      })
        .then((google) => {
          if (cancelled || !containerRef.current) return;
          engineRef.current = "google";
          const map = new google.maps.Map(containerRef.current, {
            center: { lat: -33.8688, lng: 151.2093 },
            zoom: 12,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            zoomControl: true,
            gestureHandling: "greedy",
          });
          infoWindowRef.current = new google.maps.InfoWindow();
          mapRef.current = map;
          setFallbackReason("");
          setReadyTick((t) => t + 1);
        })
        .catch((err) => {
          if (cancelled) return;
          setFallbackReason(err.message || "Google Maps indisponível");
          initLeaflet();
        });
    } else {
      initLeaflet();
    }

    return () => {
      cancelled = true;
      if (engineRef.current === "leaflet" && mapRef.current) {
        mapRef.current.remove();
      }
      markersRef.current.forEach((m) => m.setMap?.(null));
      markersRef.current = [];
      mapRef.current = null;
      layerRef.current = null;
      tileRef.current = null;
      engineRef.current = null;
    };
  }, [googleMapsApiKey]);

  // Toggle map / satellite
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (engineRef.current === "google") {
      map.setMapTypeId(mapStyle === "satellite" ? "hybrid" : "roadmap");
      return;
    }
    if (engineRef.current === "leaflet" && window.L) {
      if (tileRef.current) map.removeLayer(tileRef.current);
      const url =
        mapStyle === "satellite"
          ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
      tileRef.current = window.L.tileLayer(url, {
        attribution: "&copy; Esri",
        maxZoom: 19,
      }).addTo(map);
      tileRef.current.bringToBack();
    }
  }, [mapStyle, readyTick]);

  // Render markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const list = selectedDayPois && selectedDayPois.length > 0 ? selectedDayPois : pois;
    const valid = list.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    if (valid.length === 0) return;

    if (engineRef.current === "google" && window.google?.maps) {
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];

      const bounds = new window.google.maps.LatLngBounds();
      valid.forEach((p, idx) => {
        const color = getPinColor(p.category);
        const marker = new window.google.maps.Marker({
          position: { lat: p.lat, lng: p.lng },
          map,
          title: p.name,
          icon: {
            url: getPinSvgDataUrl(idx + 1, color),
            scaledSize: new window.google.maps.Size(32, 40),
            anchor: new window.google.maps.Point(16, 40),
          },
        });
        const badge = CATEGORY_LABELS[p.category] || p.category;
        marker.addListener("click", () => {
          infoWindowRef.current.setContent(
            `<div style="min-width:185px;font-family:system-ui,sans-serif">
              <strong style="font-size:13px">${idx + 1}. ${p.name}</strong><br/>
              <span style="font-size:11px;color:#475569">${p.city} • ${badge}</span><br/>
              ${p.notes ? `<p style="font-size:11px;margin:4px 0 0;color:#334155">${p.notes}</p>` : ""}
              <a href="${p.mapsUrl}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;color:#1d4ed8;font-weight:600;text-decoration:underline">Abrir no Google Maps ↗</a>
            </div>`,
          );
          infoWindowRef.current.open(map, marker);
        });
        markersRef.current.push(marker);
        bounds.extend({ lat: p.lat, lng: p.lng });
      });

      boundsRef.current = bounds;
      if (valid.length === 1) {
        map.setCenter({ lat: valid[0].lat, lng: valid[0].lng });
        map.setZoom(14);
      } else {
        map.fitBounds(bounds, 40);
      }
      return;
    }

    if (engineRef.current === "leaflet" && layerRef.current && window.L) {
      layerRef.current.clearLayers();
      const bounds = [];
      valid.forEach((p, idx) => {
        const color = getPinColor(p.category);
        const marker = window.L.marker([p.lat, p.lng], {
          icon: createLeafletTeardropIcon(idx + 1, color),
        }).addTo(layerRef.current);

        const badge = CATEGORY_LABELS[p.category] || p.category;
        marker.bindPopup(
          `<div style="min-width:185px">
            <strong style="font-size:13px">${idx + 1}. ${p.name}</strong><br/>
            <span style="font-size:11px;color:#475569">${p.city} • ${badge}</span><br/>
            ${p.notes ? `<p style="font-size:11px;margin:4px 0 0">${p.notes}</p>` : ""}
            <a href="${p.mapsUrl}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;color:#1d4ed8;font-weight:600;text-decoration:underline">Abrir no Google Maps ↗</a>
          </div>`,
        );
        bounds.push([p.lat, p.lng]);
      });

      boundsRef.current = bounds;
      if (bounds.length === 1) {
        map.setView(bounds[0], 14);
      } else {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
    }
  }, [pois, selectedDayPois, readyTick]);

  function fitMap() {
    const map = mapRef.current;
    const bounds = boundsRef.current;
    if (!map || !bounds) return;
    if (engineRef.current === "google") {
      map.fitBounds(bounds, 40);
    } else if (engineRef.current === "leaflet" && bounds.length > 0) {
      if (bounds.length === 1) map.setView(bounds[0], 14);
      else map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }

  return html`
    <div class="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
      <div ref=${containerRef} style=${{ height, width: "100%" }} />

      <div class="absolute top-2.5 right-2.5 z-[400] flex flex-col gap-1.5">
        <button
          type="button"
          onClick=${() => setMapStyle(mapStyle === "clean" ? "satellite" : "clean")}
          class="px-2.5 py-1.5 bg-white/95 hover:bg-white text-slate-800 rounded-lg shadow-md border border-slate-200 text-[11px] font-semibold"
        >
          ${mapStyle === "clean" ? "🛰️ Satélite" : "🗺️ Mapa"}
        </button>
      </div>

      ${fallbackReason &&
      html`
        <div class="absolute top-2.5 left-2.5 z-[400] px-2.5 py-1 bg-amber-50/95 border border-amber-300 text-amber-900 rounded-lg text-[10px] font-medium max-w-[220px]">
          ${fallbackReason} (usando mapa alternativo)
        </div>
      `}

      <button
        type="button"
        onClick=${fitMap}
        class="absolute bottom-3 left-3 z-[400] px-2.5 py-1.5 bg-white/95 hover:bg-white text-slate-800 rounded-lg shadow-md border border-slate-200 text-[11px] font-semibold flex items-center gap-1"
      >
        ⛶ Ajustar mapa
      </button>
    </div>
  `;
}
