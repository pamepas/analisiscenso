
/* Censo 2022 dashboard - app.js */
(() => {
  'use strict';

  // ---------- helpers ----------
  const fmt = new Intl.NumberFormat('es-AR');
  const fmt1 = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtPct = (n) => fmt1.format(n) + '%';
  const num = (v) => typeof v === 'number' ? v : parseFloat(String(v).replace(/\./g,'').replace(',','.'));

  function formatValue(v) {
    if (typeof v !== 'number') return v == null ? '-' : v;
    if (Number.isInteger(v)) return fmt.format(v);
    return fmt1.format(v);
  }

  // palette (warm, good contrast)
  const P = {
    primary: '#B85C2C',
    primaryDark: '#8F4320',
    primaryLight: '#E0A06A',
    primaryPale: 'rgba(184,92,44,0.15)',
    accent: '#2E6B62',
    accentLight: '#5A9A90',
    accentPale: 'rgba(46,107,98,0.15)',
    gold: '#D89B3D',
    sand: '#D8C7A8',
    ink: '#2C241D',
    muted: '#7A7168',
    grid: '#E8DFD4',
    cat: '#B85C2C',
    other: '#D9CABB',
    caba: '#2E6B62',
  };

  const palette6 = ['#B85C2C','#2E6B62','#D89B3D','#7A5A44','#5A9A90','#C9895A','#8F4320','#A8C5BF'];
  const paletteStack = ['#2E6B62','#5A9A90','#D89B3D','#B85C2C','#7A5A44','#C9B8A5'];

  Chart.defaults.font.family = "'Source Sans 3', 'Segoe UI', sans-serif";
  Chart.defaults.color = '#5C534A';
  Chart.defaults.scale.grid.color = '#EBE2D8';
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 10;
  Chart.defaults.plugins.tooltip.backgroundColor = '#2C241D';
  Chart.defaults.plugins.tooltip.titleFont = { weight: '600' };
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 6;

  const charts = {};

  // ---------- data access ----------
  const D = CENSO; // from data.js
  const prov = D['2 Provincias'].records;
  const cocina = D['3 Cocina'].records;
  const servicios = D['4 Servicios'].records;
  const comp = D['5 Catamarca vs pais'].records;
  const densInt = D['6 Densidad e internet'].records;
  const hist = D['7 Censos 1869-2022'].records;
  const mayores = D['8 Mayores de 65'].records;
  const saludSexo = D['9 Salud y sexo'].records;
  const educ = D['10 Educacion'].records;
  const nivel = D['11 Nivel educativo'].records;
  const edades = D['12 Edades'].records;
  const deptos = D['13 Deptos Catamarca'].records;

  const isCata = (name) => String(name).toLowerCase().includes('catamarca');

  // ---------- counters ----------
  function animateCounters() {
    const counters = document.querySelectorAll('.counter');
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.dataset.done) return;
        el.dataset.done = '1';
        const target = parseFloat(el.dataset.target);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const duration = 1600;
        const start = performance.now();
        function tick(now) {
          const t = Math.min((now - start) / duration, 1);
          const ease = 1 - Math.pow(1 - t, 3);
          const val = target * ease;
          el.textContent = (decimals ? fmt1.format(val) : fmt.format(Math.round(val))) + suffix;
          if (t < 1) requestAnimationFrame(tick);
          else el.textContent = (decimals ? fmt1.format(target) : fmt.format(Math.round(target))) + suffix;
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.3 });
    counters.forEach(c => obs.observe(c));
  }

  // ---------- chart 1: population comparison ----------
  function chartPoblacion() {
    const ctx = document.getElementById('chartPoblacion');
    charts.poblacion = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Argentina', 'Catamarca'],
        datasets: [{
          label: 'Población 2022',
          data: [45892285, 429562],
          backgroundColor: [P.accent, P.primary],
          borderRadius: 6,
          borderSkipped: false,
          barPercentage: 0.5,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ' ' + fmt.format(c.raw) + ' habitantes' } }
        },
        scales: {
          y: { beginAtZero: true, ticks: { callback: (v) => v >= 1000000 ? (v/1000000)+' M' : fmt.format(v) } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // ---------- gauge helper ----------
  function makeGauge(canvasId, value, max, color, label) {
    const ctx = document.getElementById(canvasId);
    return new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: [label, 'Resto'],
        datasets: [{
          data: [value, max - value],
          backgroundColor: [color, '#ECE4DA'],
          borderWidth: 0,
          circumference: 220,
          rotation: 250,
          cutout: '78%',
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => c.dataIndex === 0 ? ' ' + fmt1.format(c.raw) + '%' : null } }
        }
      },
      plugins: [{
        id: 'gaugeText',
        afterDraw(chart) {
          const {ctx, chartArea} = chart;
          if (!chartArea) return;
          const x = (chartArea.left + chartArea.right) / 2;
          const y = chartArea.bottom - 10;
          ctx.save();
          ctx.font = "700 28px 'DM Serif Display', Georgia, serif";
          ctx.fillStyle = '#2C241D';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(fmt1.format(value) + '%', x, y);
          ctx.restore();
        }
      }]
    });
  }

  function chartGauges() {
    // Catamarca pop / total pop = 0.936%, surface 2.765%
    makeGauge('gaugePob', 0.94, 100, P.primary, 'Población');
    makeGauge('gaugeSup', 2.77, 100, P.accent, 'Superficie');
  }

  // ---------- progress bars ----------
  function chartProgress() {
    const items = [
      { label: 'Agua de red', ar: 85, cata: 93.8 },
      { label: 'Cloaca', ar: 61.3, cata: 51.6 },
      { label: 'Gas de red para cocinar', ar: 52.7, cata: 15.3 },
      { label: 'Internet en la vivienda', ar: 76.5, cata: 63.7 },
      { label: 'Computadora o tablet', ar: 57.2, cata: 48.1 },
      { label: 'Obra social o prepaga', ar: 60.9, cata: 56.5 },
    ];
    const el = document.getElementById('progressList');
    el.innerHTML = items.map(it => `
      <div class="progress-row">
        <div class="progress-name">${it.label}</div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${it.ar}%"></div>
          <div class="progress-marker" style="left:${it.cata}%" title="Catamarca: ${fmt1.format(it.cata)}%"></div>
        </div>
        <div class="progress-vals"><strong>${fmt1.format(it.cata)}%</strong> / ${fmt1.format(it.ar)}%</div>
      </div>
    `).join('') + `
      <div class="progress-legend">
        <span class="leg"><i class="bar"></i> Argentina (barra)</span>
        <span class="leg"><i class="mark"></i> Catamarca (marcador)</span>
      </div>`;

    // animate fill on scroll
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.querySelectorAll('.progress-fill').forEach((f, i) => {
            const w = f.style.width;
            f.style.width = '0';
            requestAnimationFrame(() => { f.style.width = w; });
          });
          obs.disconnect();
        }
      });
    }, { threshold: 0.2 });
    obs.observe(el);
  }

  // ---------- provinces bar chart ----------
  let provSortMode = 'pob';
  function getProvSorted() {
    const arr = [...prov];
    if (provSortMode === 'pob') arr.sort((a,b) => b['Población 2022'] - a['Población 2022']);
    else if (provSortMode === 'crec') arr.sort((a,b) => b['Crecimiento 2010-2022 (%)'] - a['Crecimiento 2010-2022 (%)']);
    else if (provSortMode === 'dens') arr.sort((a,b) => b['Densidad 2022 (hab/km²)'] - a['Densidad 2022 (hab/km²)']);
    return arr;
  }

  function chartProvincias() {
    const ctx = document.getElementById('chartProvincias');
    const render = () => {
      const arr = getProvSorted();
      const labels = arr.map(r => r['Provincia'] === 'Ciudad Autónoma de Buenos Aires' ? 'CABA' : r['Provincia']);
      let values, label, fmtFn;
      if (provSortMode === 'pob') { values = arr.map(r => r['Población 2022']); label = 'Población 2022'; fmtFn = v => fmt.format(v) + ' hab.'; }
      else if (provSortMode === 'crec') { values = arr.map(r => r['Crecimiento 2010-2022 (%)']); label = 'Crecimiento 2010-2022 (%)'; fmtFn = v => fmt1.format(v) + '%'; }
      else { values = arr.map(r => r['Densidad 2022 (hab/km²)']); label = 'Densidad (hab/km²)'; fmtFn = v => fmt1.format(v) + ' hab/km²'; }
      const colors = arr.map(r => isCata(r['Provincia']) ? P.primary : (r['Provincia'].startsWith('Ciudad') ? P.accent : '#D8CABB'));
      const borders = arr.map(r => isCata(r['Provincia']) ? P.primaryDark : (r['Provincia'].startsWith('Ciudad') ? P.accent : '#C9B8A5'));

      if (charts.provincias) charts.provincias.destroy();
      charts.provincias = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets: [{ label, data: values, backgroundColor: colors, borderColor: borders, borderWidth: 1, borderRadius: 4, borderSkipped: false }] },
        options: {
          indexAxis: 'y',
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (c) => ' ' + fmtFn(c.raw) } }
          },
          scales: {
            x: { ticks: { callback: (v) => provSortMode === 'pob' ? (v >= 1000000 ? (v/1000000).toFixed(1)+' M' : fmt.format(v)) : fmt1.format(v) } },
            y: { grid: { display: false }, ticks: { font: { size: 12 } } }
          }
        }
      });
    };
    render();
    document.getElementById('provSort').addEventListener('change', (e) => { provSortMode = e.target.value; render(); });
  }

  // ---------- bubbles ----------
  function chartBurbujas() {
    const ctx = document.getElementById('chartBurbujas');
    const data = prov.map(r => ({
      x: r['Superficie (km²)'],
      y: r['Densidad 2022 (hab/km²)'],
      r: Math.max(6, Math.sqrt(r['Población 2022']) / 280),
      label: r['Provincia'],
      pob: r['Población 2022']
    }));
    charts.burbujas = new Chart(ctx, {
      type: 'bubble',
      data: {
        datasets: [{
          label: 'Provincias',
          data: data,
          backgroundColor: data.map(d => isCata(d.label) ? 'rgba(184,92,44,0.75)' : (d.label.startsWith('Ciudad') ? 'rgba(46,107,98,0.65)' : 'rgba(216,199,168,0.75)')),
          borderColor: data.map(d => isCata(d.label) ? P.primaryDark : (d.label.startsWith('Ciudad') ? P.accent : '#BFAF96')),
          borderWidth: 1.5,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => {
                const d = c.raw;
                return [` ${d.label}`, ` Población: ${fmt.format(d.pob)}`, ` Superficie: ${fmt1.format(d.x)} km²`, ` Densidad: ${fmt1.format(d.y)} hab/km²`];
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: 'Superficie (km²)' }, ticks: { callback: v => fmt.format(v) } },
          y: { title: { display: true, text: 'Densidad (hab/km²)' }, type: 'logarithmic', ticks: { callback: v => [1,2,5,10,20,50,100,200,500,1000,5000,15000].includes(v) ? fmt.format(v) : '' } }
        }
      }
    });
  }

  // ---------- dispersion ----------
  function chartDispersion() {
    const ctx = document.getElementById('chartDispersion');
    const build = (includeCaba) => {
      const arr = densInt.filter(r => includeCaba || !r['Provincia'].startsWith('Ciudad'));
      return arr.map(r => ({
        x: r['Densidad (hab/km²)'],
        y: r['Hogares con internet (%)'],
        label: r['Provincia'],
        cata: isCata(r['Provincia']),
        caba: r['Provincia'].startsWith('Ciudad')
      }));
    };
    const render = () => {
      const includeCaba = document.getElementById('toggleCaba').checked;
      const data = build(includeCaba);
      if (charts.dispersion) charts.dispersion.destroy();
      charts.dispersion = new Chart(ctx, {
        type: 'scatter',
        data: {
          datasets: [{
            label: 'Provincias',
            data: data,
            backgroundColor: data.map(d => d.cata ? P.primary : (d.caba ? P.accent : '#D2A06A')),
            borderColor: data.map(d => d.cata ? P.primaryDark : (d.caba ? P.accent : '#B8875A')),
            pointRadius: data.map(d => (d.cata || d.caba) ? 7 : 5),
            pointHoverRadius: 8,
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (c) => [` ${c.raw.label}`, ` Densidad: ${fmt1.format(c.raw.x)} hab/km²`, ` Internet: ${fmt1.format(c.raw.y)}%`] } }
          },
          scales: {
            x: { type: includeCaba ? 'logarithmic' : 'linear', title: { display: true, text: 'Densidad (hab/km²)' }, ticks: { callback: v => [1,2,5,10,20,50,100,200,500,1000,5000,15000].includes(v) ? fmt.format(v) : (includeCaba ? '' : fmt.format(v)) } },
            y: { title: { display: true, text: 'Hogares con internet (%)' }, min: 40, max: 95 }
          }
        }
      });
    };
    render();
    document.getElementById('toggleCaba').addEventListener('change', render);
  }

  // ---------- cocina stacked ----------
  function chartCocina() {
    const ctx = document.getElementById('chartCocina');
    const labels = cocina.map(r => r['Provincia'] === 'Ciudad Autónoma de Buenos Aires' ? 'CABA' : r['Provincia']);
    const keys = ['Gas de red', 'Gas en garrafa', 'Gas en tubo o a granel', 'Electricidad', 'Leña o carbón', 'Otro'];
    const colors = ['#2E6B62','#B85C2C','#D89B3D','#5A8FA8','#7A5A44','#C9B8A5'];
    const datasets = keys.map((k, i) => ({
      label: k,
      data: cocina.map(r => {
        const total = r['Total de hogares'];
        return +((r[k] / total) * 100).toFixed(2);
      }),
      backgroundColor: colors[i],
      borderWidth: 0,
      borderRadius: 2,
    }));
    charts.cocina = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt1.format(c.raw)}%` } }
        },
        scales: {
          x: { stacked: true, max: 100, ticks: { callback: v => v + '%' } },
          y: { stacked: true, grid: { display: false }, ticks: { font: { size: 12 } } }
        }
      }
    });
  }

  // ---------- heatmap ----------
  function heatColor(v) {
    // v 0-100. warm scale light -> dark terracotta
    const stops = [
      [0,   [246,239,230]],
      [35,  [240,214,184]],
      [55,  [227,168,106]],
      [75,  [201,106,43]],
      [100, [122,58,20]]
    ];
    let a = stops[0], b = stops[stops.length-1];
    for (let i=0;i<stops.length-1;i++){
      if (v >= stops[i][0] && v <= stops[i+1][0]) { a=stops[i]; b=stops[i+1]; break; }
    }
    const t = (v - a[0]) / (b[0]-a[0] || 1);
    const rgb = a[1].map((av, i) => Math.round(av + (b[1][i]-av)*t));
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  }
  function textForBg(v) { return v >= 70 ? '#fff' : '#3A2E24'; }

  function chartHeatmap() {
    const cols = ['Agua de red (%)', 'Cloaca (%)', 'Gas de red para cocinar (%)', 'Internet en la vivienda (%)', 'Computadora o tablet (%)'];
    const colLabels = ['Agua de red', 'Cloaca', 'Gas de red', 'Internet', 'Computadora / tablet'];
    const table = document.getElementById('heatmap');
    let html = '<thead><tr><th class="rowhead">Provincia</th>' + colLabels.map(c=>`<th>${c}</th>`).join('') + '</tr></thead><tbody>';
    servicios.forEach(r => {
      const name = r['Provincia'] === 'Ciudad Autónoma de Buenos Aires' ? 'CABA' : r['Provincia'];
      const cata = isCata(r['Provincia']);
      html += `<tr>`;
      html += `<th class="rowhead" style="${cata?'color:#B85C2C;font-weight:700':''}">${name}</th>`;
      cols.forEach(c => {
        const v = r[c];
        const bg = heatColor(v);
        const fg = textForBg(v);
        html += `<td class="cell" style="background:${bg};color:${fg}">${fmt1.format(v)}%</td>`;
      });
      html += `</tr>`;
    });
    html += '</tbody>';
    table.innerHTML = html;
  }

  // ---------- historic line ----------
  function chartHistorico() {
    const ctx = document.getElementById('chartHistorico');
    charts.historico = new Chart(ctx, {
      type: 'line',
      data: {
        labels: hist.map(r => r['Año del censo']),
        datasets: [{
          label: 'Población total',
          data: hist.map(r => r['Población total']),
          borderColor: P.primary,
          backgroundColor: 'rgba(184,92,44,0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: P.primary,
          borderWidth: 3,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ' ' + fmt.format(c.raw) + ' habitantes' } }
        },
        scales: {
          y: { ticks: { callback: v => (v/1000000) + ' M' } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // ---------- mayores 65 ----------
  function chartMayores() {
    const ctx = document.getElementById('chartMayores');
    charts.mayores = new Chart(ctx, {
      type: 'line',
      data: {
        labels: mayores.map(r => r['Año del censo']),
        datasets: [
          {
            label: 'Argentina',
            data: mayores.map(r => r['Argentina (%)']),
            borderColor: P.accent,
            backgroundColor: P.accent,
            tension: 0.3,
            pointRadius: 4,
            borderWidth: 3,
          },
          {
            label: 'Catamarca',
            data: mayores.map(r => r['Catamarca (%)']),
            borderColor: P.primary,
            backgroundColor: P.primary,
            tension: 0.3,
            pointRadius: 4,
            borderWidth: 3,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt1.format(c.raw)}%` } }
        },
        scales: {
          y: { min: 5, max: 13, ticks: { callback: v => v + '%' } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // ---------- salud donut ----------
  function chartSalud() {
    const ctx = document.getElementById('chartSalud');
    const rows = saludSexo.filter(r => String(r['Categoría']).startsWith('Cobertura'));
    const labels = ['Obra social o prepaga', 'Programas o planes estatales', 'Sin cobertura'];
    const values = rows.map(r => r['Argentina']);
    charts.salud = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: [P.accent, P.gold, P.primary],
          borderColor: '#fff',
          borderWidth: 3,
          hoverOffset: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (c) => ` ${c.label}: ${fmt.format(c.raw)} (${fmt1.format(c.raw/values.reduce((a,b)=>a+b,0)*100)}%)` } }
        }
      }
    });
  }

  // ---------- sexo polar ----------
  function chartSexo() {
    const ctx = document.getElementById('chartSexo');
    const rows = saludSexo.filter(r => String(r['Categoría']).startsWith('Sexo'));
    const labels = ['Mujeres', 'Varones'];
    const values = rows.map(r => r['Argentina']);
    charts.sexo = new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: ['rgba(184,92,44,0.72)', 'rgba(46,107,98,0.72)'],
          borderColor: [P.primary, P.accent],
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (c) => ` ${c.label}: ${fmt.format(c.raw)}` } }
        },
        scales: { r: { ticks: { display: false }, grid: { color: '#E8DFD4' } } }
      }
    });
  }

  // ---------- embudo (horizontal bar funnel) ----------
  function chartEmbudo() {
    const ctx = document.getElementById('chartEmbudo');
    const labels = educ.map(r => r['Etapa']);
    const values = educ.map(r => r['Personas']);
    // reverse for funnel top-to-bottom (already in order)
    const colors = ['#2E6B62', '#4F8E84', '#D89B3D', '#D07A45', '#B85C2C'];
    charts.embudo = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Personas',
          data: values,
          backgroundColor: colors,
          borderRadius: 6,
          borderSkipped: false,
          barPercentage: 0.65,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ' ' + fmt.format(c.raw) + ' personas' } }
        },
        scales: {
          x: { ticks: { callback: v => (v/1000000) + ' M' } },
          y: { grid: { display: false }, ticks: { font: { size: 12 } } }
        }
      }
    });
  }

  // ---------- piramide ----------
  function chartPiramide() {
    const ctx = document.getElementById('chartPiramide');
    const labels = edades.map(r => r['Edad']);
    const mujeres = edades.map(r => -r['Mujeres']);
    const varones = edades.map(r => r['Varones']);
    charts.piramide = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Mujeres', data: mujeres, backgroundColor: 'rgba(184,92,44,0.78)', borderRadius: 3, borderSkipped: false },
          { label: 'Varones', data: varones, backgroundColor: 'rgba(46,107,98,0.78)', borderRadius: 3, borderSkipped: false },
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${fmt.format(Math.abs(c.raw))}`
            }
          }
        },
        scales: {
          x: {
            stacked: false,
            ticks: { callback: v => fmt.format(Math.abs(v)) },
            grid: { color: '#EBE2D8' }
          },
          y: { stacked: true, grid: { display: false }, ticks: { font: { size: 11 } } }
        }
      }
    });
  }

  // ---------- nivel educativo stacked ----------
  function chartEducacion() {
    const ctx = document.getElementById('chartEducacion');
    // filter out Sin instrucción for stacked (no breakdown) or include separately
    const rows = nivel.filter(r => r['Nivel'] !== 'Sin instrucción');
    const labels = rows.map(r => r['Nivel']);
    charts.educacion = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Completo', data: rows.map(r => r['Completo'] || 0), backgroundColor: P.accent, borderRadius: 4, borderSkipped: false },
          { label: 'Incompleto', data: rows.map(r => r['Incompleto'] || 0), backgroundColor: '#E0B07A', borderRadius: 4, borderSkipped: false },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt.format(c.raw)}` } }
        },
        scales: {
          x: { grid: { display: false } },
          y: { ticks: { callback: v => (v/1000000).toFixed(1) + ' M' } }
        }
      }
    });
  }

  // ---------- radar Catamarca vs pais ----------
  function chartRadar() {
    const ctx = document.getElementById('chartRadar');
    const labels = comp.map(r => r['Indicador (% de hogares, salvo salud)'].replace(' (% de personas)','').replace(' en la vivienda','').replace(' para cocinar',''));
    charts.radar = new Chart(ctx, {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: 'Argentina',
            data: comp.map(r => r['Argentina']),
            borderColor: P.accent,
            backgroundColor: 'rgba(46,107,98,0.15)',
            pointBackgroundColor: P.accent,
            borderWidth: 2,
          },
          {
            label: 'Catamarca',
            data: comp.map(r => r['Catamarca']),
            borderColor: P.primary,
            backgroundColor: 'rgba(184,92,44,0.18)',
            pointBackgroundColor: P.primary,
            borderWidth: 2,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt1.format(c.raw)}%` } } },
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { stepSize: 20, backdropColor: 'transparent', callback: v => v + '%' },
            grid: { color: '#E3DAD0' },
            angleLines: { color: '#E3DAD0' },
            pointLabels: { font: { size: 12 }, color: '#4A423A' }
          }
        }
      }
    });
  }

  // ---------- deptos bars ----------
  function chartDeptos() {
    const ctx = document.getElementById('chartDeptos');
    const arr = [...deptos].sort((a,b) => b['Población 2022'] - a['Población 2022']);
    charts.deptos = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: arr.map(r => r['Departamento']),
        datasets: [{
          label: 'Población 2022',
          data: arr.map(r => r['Población 2022']),
          backgroundColor: arr.map(r => r['Departamento'] === 'Capital' ? P.primary : '#D9C4A8'),
          borderColor: arr.map(r => r['Departamento'] === 'Capital' ? P.primaryDark : '#C9AF8E'),
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ' ' + fmt.format(c.raw) + ' hab.' } }
        },
        scales: {
          x: { ticks: { callback: v => fmt.format(v) } },
          y: { grid: { display: false }, ticks: { font: { size: 12 } } }
        }
      }
    });
  }

  // ---------- tables ----------
  function renderTable(tableId, rows, defaultKey, defaultDir='desc') {
    const table = document.getElementById(tableId);
    const tbody = table.querySelector('tbody');
    const headers = table.querySelectorAll('th');
    let sortKey = defaultKey;
    let sortDir = defaultDir;

    const render = () => {
      const arr = [...rows].sort((a,b) => {
        const va = a[sortKey], vb = b[sortKey];
        const type = table.querySelector(`th[data-k="${sortKey}"]`)?.dataset.t;
        let cmp;
        if (type === 's') cmp = String(va).localeCompare(String(vb), 'es');
        else cmp = (num(va)||0) - (num(vb)||0);
        return sortDir === 'asc' ? cmp : -cmp;
      });
      tbody.innerHTML = arr.map(r => {
        const cata = isCata(r['Provincia'] || r['Departamento'] || '');
        return `<tr class="${cata ? 'catamarca-row' : ''}">` + Array.from(headers).map(th => {
          const k = th.dataset.k;
          const t = th.dataset.t;
          const v = r[k];
          if (t === 's') return `<td>${v}</td>`;
          return `<td>${formatValue(v)}</td>`;
        }).join('') + '</tr>';
      }).join('');
      headers.forEach(th => {
        const base = th.textContent.replace(/[ ▲▼]$/, '').replace(/\s[▲▼]$/,'');
        // store base
        if (!th.dataset.base) th.dataset.base = th.textContent.trim();
        th.textContent = th.dataset.base + (th.dataset.k === sortKey ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '');
      });
    };

    headers.forEach(th => {
      th.addEventListener('click', () => {
        const k = th.dataset.k;
        if (sortKey === k) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        else { sortKey = k; sortDir = th.dataset.t === 's' ? 'asc' : 'desc'; }
        render();
      });
    });
    render();
  }

  // ---------- init ----------
  function init() {
    animateCounters();
    chartPoblacion();
    chartGauges();
    chartProgress();
    chartProvincias();
    chartBurbujas();
    chartDispersion();
    chartCocina();
    chartHeatmap();
    chartHistorico();
    chartMayores();
    chartSalud();
    chartSexo();
    chartEmbudo();
    chartPiramide();
    chartEducacion();
    chartRadar();
    chartDeptos();
    renderTable('tablaProvincias', prov, 'Población 2022', 'desc');
    renderTable('tablaDeptos', deptos, 'Población 2022', 'desc');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
