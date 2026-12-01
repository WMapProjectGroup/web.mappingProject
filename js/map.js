let houstonParksData = null;
let neighborhoodPopulationData = {};
/* Houston Green Spaces Web Mapping Project*/

// Load Houston Super Neighborhood population data.
fetch('data/houston_super_neighborhood_population_2024.csv')
    .then(response => {
        if (!response.ok) {
            throw new Error('Could not load population CSV');
        }
        return response.text();
    })
    .then(csvText => {
        const rows = csvText.trim().split(/\r?\n/);

        // Skip the header row.
        rows.slice(1).forEach(row => {
            const columns = row.split(',');
            const neighborhoodID = Number(columns[0]);
            const population = Number(columns[2]);

            if (Number.isFinite(neighborhoodID) &&
                Number.isFinite(population)) {
                neighborhoodPopulationData[neighborhoodID] = population;
            }
        });

        console.log('Population data loaded:', neighborhoodPopulationData);
    })
    .catch(error => console.error('Population data error:', error));

//Initialize the map centered on Houston, Texas.
var map = L.map('map').setView([29.7604, -95.3698], 11);

// Add the OpenStreetMap basemap.
var mapLink = '<a href="https://www.openstreetmap.org">OpenStreetMap</a>';

L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5g2q_1_42ce364139de29fc796b8e4c', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 19
}).addTo(map);

/* Houston Super Neighborhood Boundaries */

fetch('data/COH_Super_Neighborhoods_view_-5705252749292437084.geojson')
  .then(response => {
    if (!response.ok) {
      throw new Error('Could not load neighborhood data');
    }
    return response.json();
  })
  .then(data => {
    const neighborhoodsLayer = L.geoJSON(data, {
      style: {
        color: '#2878B5',
        weight: 2,
        fillColor: '#58A5D8',
        fillOpacity: 0
      },
      onEachFeature: function(feature, layer) {
  layer.on('click', function() {
  const neighborhoodName = feature.properties.SNBNAME;

  const results = document.getElementById('analysisResults');

if (!houstonParksData) {
    results.innerHTML =
        '<h3>Park Coverage Analysis</h3>' +
        '<p>Selected Neighborhood: ' + neighborhoodName + '</p>' +
        '<p>Park data is still loading. Please click again.</p>';
    return;
}

const neighborhoodArea = turf.area(feature);
let parkArea = 0;

houstonParksData.features.forEach(function(park) {
    try {
        const intersection = turf.intersect(
            turf.featureCollection([feature, park])
        );

        if (intersection) {
            parkArea += turf.area(intersection);
        }
    } catch (error) {
        console.warn('Could not analyze park:', error);
    }
});

const coveragePercent = (parkArea / neighborhoodArea) * 100;

// Get the population using the neighborhood's POLYID.
const neighborhoodID = feature.properties.POLYID;
const population = neighborhoodPopulationData[neighborhoodID];

// Calculate square meters of park space per 1,000 residents.
const parkAreaPer1000 =
    Number.isFinite(population) && population > 0
        ? (parkArea / population) * 1000
        : null;

results.innerHTML =
    '<h3>Park Coverage Analysis</h3>' +
    '<p><em>Coverage includes all park types, regardless of the selected filter.</em></p>' +
    '<p>Selected Neighborhood: ' + neighborhoodName + '</p>' +
    '<p>Neighborhood Population (2024): ' +
    (population !== undefined ? population.toLocaleString() : 'Data unavailable') +
    '</p>' +
    '<div class="coverage-stats">' +
    '<p>Neighborhood Area: ' +
    (neighborhoodArea / 1000000).toFixed(2) + ' km²</p>' +
    '<p>Park Area: ' +
    (parkArea / 1000000).toFixed(2) + ' km²</p>' +
    '<p><strong>Park Coverage: ' +
    coveragePercent.toFixed(2) + '%</strong></p>' +
    '<p>Park Area per 1,000 Residents: ' +
    (parkAreaPer1000 !== null
        ? parkAreaPer1000.toLocaleString(undefined, {
            maximumFractionDigits: 2
          })
        : 'Data unavailable') +
    ' m²</p>' +
'</div>';
});
        if (feature.properties) {
          layer.bindPopup(
    '<b>Houston Super Neighborhood</b><br>' +
    '<strong>' + feature.properties.SNBNAME + '</strong><br>' +
    'View the park coverage results for this neighborhood below the map.'
);
        }
      }
    }).addTo(map);
  })
  .catch(error => console.error(error));

/* Houston Parks Layer */
fetch('data/houston_parks.geojson')
  .then(response => {
    if (!response.ok) {
      throw new Error('Could not load Houston Parks data');
    }
    return response.json();
  })
  .then(data => {
    houstonParksData = data;
    const parksLayer = L.geoJSON(data, {
      style: {
        color: '#267A3E',
        weight: 1,
        fillColor: '#4CAF50',
        fillOpacity: 0.65
      },
      onEachFeature: function(feature, layer) {
        layer.bindPopup(
  '<b>' + feature.properties.Name + '</b><br>' +
  'Park Type: ' + feature.properties.Park_Type + '<br>' +
  'Size: ' + feature.properties.Park_Acres + ' acres<br>' +
  'Address: ' + feature.properties.Address
);
      }
    }).addTo(map);
    // Filter Houston parks by type
document.getElementById('parkTypeSelect').addEventListener('change', function() {
  const selectedType = this.value;

  parksLayer.eachLayer(function(layer) {
    const parkType = layer.feature.properties.Park_Type || '';

    if (selectedType === 'all' || parkType.includes(selectedType)) {
      if (!map.hasLayer(layer)) {
        map.addLayer(layer);
      }
    } else {
      if (map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    }
  });
});
  })
  .catch(error => console.error(error));

  // Reset map to the original Houston view
document.getElementById('resetMapBtn').addEventListener('click', function() {
    map.setView([29.7604, -95.3698], 11);
});
