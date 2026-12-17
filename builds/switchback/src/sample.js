// A synthetic hilly route for the "Load sample" button. Made up, not a real track.
(function (root) {
  'use strict';
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // control points: [distance km, elevation m]
  var SHAPE = [[0, 120], [2, 135], [3.2, 210], [5.4, 215], [6, 205], [8.5, 420], [9.2, 410], [10.5, 520], [12, 300], [14, 180], [15.5, 190], [17, 330], [18, 250], [20, 140]];
  function elevationAt(km) {
    for (var i = 1; i < SHAPE.length; i++) if (km <= SHAPE[i][0]) {
      var a = SHAPE[i - 1], b = SHAPE[i], f = (km - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * f;
    }
    return SHAPE[SHAPE.length - 1][1];
  }
  function sampleGpx() {
    var r = rng(7), pts = [], lat = 46.0, lon = 7.0, km = 0, t = Date.UTC(2026, 5, 6, 7, 0, 0);
    var stepM = 25;
    while (km <= 20) {
      var ele = elevationAt(km) + (r() - 0.5) * 5;
      pts.push('<trkpt lat="' + lat.toFixed(6) + '" lon="' + lon.toFixed(6) + '"><ele>' + ele.toFixed(1) + '</ele><time>' + new Date(t).toISOString() + '</time></trkpt>');
      var g = (elevationAt(km + 0.05) - elevationAt(km)) / 50, v = Math.max(1.2, 3.1 - g * 14);
      lat += stepM * 0.8 / 111195; lon += stepM * 0.6 / (111195 * Math.cos(lat * Math.PI / 180));
      km += stepM / 1000; t += stepM / v * 1000;
    }
    return '<?xml version="1.0"?><gpx version="1.1" creator="synthetic sample"><trk><name>Synthetic sample</name><trkseg>' + pts.join('') + '</trkseg></trk></gpx>';
  }
  var api = { sampleGpx: sampleGpx };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SwitchbackSample = api;
})(typeof self !== 'undefined' ? self : this);
