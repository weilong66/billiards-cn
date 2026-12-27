/* Pure-local coordinate map shared by index.html, kmap.html and cmap.html.
 *
 * Draws a latitude/longitude graticule (or an official standard-map image with
 * an approval number) and plots halls by projected coordinates as inline SVG.
 * No external tiles, no API keys, no network requests, and no hand-drawn
 * national borders or coastlines.
 */
;(function () {
  const SVG_NS = "http://www.w3.org/2000/svg"
  const TILE = 256
  const STAR_PATH =
    "M16 1.6l4.5 9.2 10.1 1.5-7.3 7.1 1.7 10.1L16 25.4 6.9 29.5l1.8-10.1L1.4 12.3l10.1-1.5z"
  const GRID_STEPS = [
    0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30,
  ]
  const SCALE_STEPS = [
    0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000,
    10000,
  ]

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag)
    if (attrs) {
      Object.keys(attrs).forEach((key) => node.setAttribute(key, attrs[key]))
    }
    if (text !== undefined) node.textContent = text
    return node
  }

  // Web Mercator projection; zoom is the usual tile zoom level.
  function project(lat, lng, zoom) {
    const s = TILE * Math.pow(2, zoom)
    const clamped = Math.max(-85, Math.min(85, lat))
    const rad = (clamped * Math.PI) / 180
    return {
      x: ((lng + 180) / 360) * s,
      y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * s,
    }
  }

  function unproject(x, y, zoom) {
    const s = TILE * Math.pow(2, zoom)
    return {
      lat:
        (180 / Math.PI) * Math.atan(Math.sinh(Math.PI - (2 * Math.PI * y) / s)),
      lng: (x / s) * 360 - 180,
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
  }

  // Shared Albers equal-area conic (25°N / 47°N, central meridian 105°E) plus
  // an affine fit against label coordinates on an official NASG standard map.
  // Coefficients are normalised to the sheet's width; project() returns world
  // pixels so zoom 3.5 frames a 3000px-wide sheet at 724px on screen.
  function fittedAlbersProjection(config) {
    const rad = Math.PI / 180
    const phi1 = 25 * rad
    const phi2 = 47 * rad
    const lam0 = 105 * rad
    const n = 0.5 * (Math.sin(phi1) + Math.sin(phi2))
    const C = Math.cos(phi1) ** 2 + 2 * n * Math.sin(phi1)
    const rho0 = Math.sqrt(C) / n
    const ax = config.ax
    const bx = config.bx
    const tx = config.tx
    const ay = config.ay
    const by = config.by
    const ty = config.ty
    const det = ax * by - bx * ay
    const BASE = 64

    function toAlbers(lat, lng) {
      const p = lat * rad
      const L = lng * rad
      const rho = Math.sqrt(C - 2 * n * Math.sin(p)) / n
      const th = n * (L - lam0)
      return { X: rho * Math.sin(th), Y: rho0 - rho * Math.cos(th) }
    }

    function fromAlbers(X, Y) {
      const rho = Math.sqrt(X * X + (rho0 - Y) * (rho0 - Y))
      const p = Math.asin(clamp((C - (n * rho) ** 2) / (2 * n), -1, 1))
      const th = Math.atan2(X, rho0 - Y)
      return { lat: p / rad, lng: (lam0 + th / n) / rad }
    }

    return {
      aspect: config.aspect,
      kmPerWorldPx: config.kmPerWorldPx,
      worldSize: (zoom) => BASE * Math.pow(2, zoom),
      project(lat, lng, zoom) {
        const a = toAlbers(lat, lng)
        const s = BASE * Math.pow(2, zoom)
        return {
          x: (ax * a.X + bx * a.Y + tx) * s,
          y: (ay * a.X + by * a.Y + ty) * s,
        }
      },
      unproject(x, y, zoom) {
        const s = BASE * Math.pow(2, zoom)
        const du = x / s - tx
        const dv = y / s - ty
        return fromAlbers((by * du - bx * dv) / det, (-ay * du + ax * dv) / det)
      },
    }
  }

  // Official NASG 1:7.4M China standard map (GS(2023)2767), 3000×2130.
  // Affine fit against seven provincial capitals (residual ≤ 44px).
  function chinaStandardProjection() {
    return fittedAlbersProjection({
      aspect: 2130 / 3000,
      kmPerWorldPx: 5824 / 64,
      ax: 1.07742491,
      bx: 0.08955826,
      tx: 0.42999334,
      ay: 0.04421032,
      by: -1.06264113,
      ty: 1.00884275,
    })
  }

  // Official NASG 1:7.4M East Asia standard map with neighbouring countries
  // (GS(2023)2766), 3000×2121. Fit against Beijing, Tianjin, Shanghai, Seoul
  // and Tokyo (residual ≤ 30px on the 9912px original, ≈ 18km). This sheet
  // carries Japan and Korea coastlines in the same approved line style.
  function eastAsiaStandardProjection() {
    return fittedAlbersProjection({
      aspect: 2121 / 3000,
      kmPerWorldPx: 40,
      ax: 1.02472414,
      bx: 0.04914858,
      tx: 0.45358858,
      ay: 0.048162,
      by: -1.01386342,
      ty: 0.97108858,
    })
  }

  // Affine equirectangular fit for the self-use 21000x29700 outline sheets.
  // svgX = ax*lng + bx*lat + tx, svgY = ay*lng + by*lat + ty; normalized by
  // the sheet width so the image and markers share one coordinate space.
  function fittedLinearProjection(config) {
    const BASE = 64
    const SHEET_W = 21000
    const ax = config.ax
    const bx = config.bx
    const tx = config.tx
    const ay = config.ay
    const by = config.by
    const ty = config.ty
    const det = ax * by - bx * ay

    return {
      aspect: config.aspect,
      kmPerWorldPx: config.kmPerWorldPx,
      worldSize: (zoom) => BASE * Math.pow(2, zoom),
      project(lat, lng, zoom) {
        const s = (BASE * Math.pow(2, zoom)) / SHEET_W
        return {
          x: (ax * lng + bx * lat + tx) * s,
          y: (ay * lng + by * lat + ty) * s,
        }
      },
      unproject(x, y, zoom) {
        const s = (BASE * Math.pow(2, zoom)) / SHEET_W
        const du = x / s - tx
        const dv = y / s - ty
        return {
          lat: (-ay * du + ax * dv) / det,
          lng: (by * du - bx * dv) / det,
        }
      },
    }
  }

  // Japan outline (japon19.svg), fitted against Soya, Nosappu and Oma capes.
  // That three-cape fit sits the sheet about 8 km north-west of the plotted
  // Tokyo halls at detail zoom (the stars land in Tokyo Bay), so the final
  // offsets re-register the coastline against the venues. They are in sheet
  // units, so they scale with zoom like the rest of the projection.
  function japanOutlineProjection() {
    return fittedLinearProjection({
      aspect: 29700 / 21000,
      kmPerWorldPx: 30.1,
      ax: 989.77,
      bx: 0.14,
      tx: -125693.46 - 60,
      ay: 19.23,
      by: -1370.13,
      ty: 61838.18 - 500,
    })
  }

  // South Korea outline (coreesud19.svg), fitted against the DMZ eastern end,
  // Jeju Island and the southern/eastern mainland tips.
  function koreaOutlineProjection() {
    return fittedLinearProjection({
      aspect: 29700 / 21000,
      kmPerWorldPx: 10.0,
      ax: 2914.64,
      bx: -62.17,
      tx: -359591.24,
      ay: 278.85,
      by: -3861.7,
      ty: 114575.92,
    })
  }

  function create(containerId, options) {
    const container =
      typeof containerId === "string"
        ? document.getElementById(containerId)
        : containerId
    const home = options.home || { lat: 35, lng: 135, zoom: 6 }
    const minZoom = options.minZoom !== undefined ? options.minZoom : 2
    const maxZoom = options.maxZoom !== undefined ? options.maxZoom : 17
    const projection = options.projection || {
      worldSize: (zoom) => TILE * Math.pow(2, zoom),
      project: project,
      unproject: unproject,
    }
    const view = { lat: home.lat, lng: home.lng, zoom: home.zoom }
    const listeners = []
    const markers = []
    const lines = []
    const references = []
    let animation = null
    let drag = null

    if (options.baseMap) container.classList.add("lm-light")

    const svg = el("svg", {
      class: "local-map",
      role: "img",
      "aria-label": options.ariaLabel || "经纬网格示意地图",
    })
    const minorLayer = el("g", { class: "lm-minor-grid" })
    const gridLayer = el("g", { class: "lm-grid" })
    const crossLayer = el("g", { class: "lm-crosses" })
    const lineLayer = el("g", { class: "lm-lines" })
    const refLayer = el("g", { class: "lm-refs" })
    const markerLayer = el("g", { class: "lm-markers" })
    ;[
      minorLayer,
      gridLayer,
      crossLayer,
      lineLayer,
      refLayer,
      markerLayer,
    ].forEach((layer) => svg.appendChild(layer))

    container.appendChild(svg)

    let baseImg = null
    if (options.baseMap) {
      baseImg = document.createElement("img")
      baseImg.className = "lm-basemap"
      baseImg.src = options.baseMap
      baseImg.alt = ""
      baseImg.draggable = false
      container.insertBefore(baseImg, svg)
    }

    if (options.credit) {
      const credit = document.createElement("div")
      credit.className = "lm-credit"
      credit.textContent = options.credit
      container.appendChild(credit)
    }

    // Thin chart frame with corner brackets, a north arrow and a live scale
    // bar give the graticule a cartographic finish without implying borders.
    const frame = document.createElement("div")
    frame.className = "lm-frame"
    frame.setAttribute("aria-hidden", "true")
    container.appendChild(frame)

    const compass = document.createElement("div")
    compass.className = "lm-compass"
    compass.setAttribute("aria-hidden", "true")
    compass.innerHTML =
      '<svg viewBox="0 0 40 56" width="40" height="56">' +
      '<path class="lm-compass-n" d="M20 10l5 17-5-4-5 4z"/>' +
      '<path class="lm-compass-s" d="M20 46l5-17-5 4-5-4z"/>' +
      '<line x1="20" y1="10" x2="20" y2="46"/>' +
      '<text x="20" y="8" text-anchor="middle">N</text>' +
      "</svg>"
    container.appendChild(compass)

    const scale = document.createElement("div")
    scale.className = "lm-scale"
    scale.setAttribute("aria-hidden", "true")
    const scaleBar = document.createElement("span")
    scaleBar.className = "lm-scale-bar"
    const scaleLabel = document.createElement("span")
    scaleLabel.className = "lm-scale-label"
    scale.appendChild(scaleBar)
    scale.appendChild(scaleLabel)
    container.appendChild(scale)

    const controls = document.createElement("div")
    controls.className = "lm-controls"
    const zoomIn = document.createElement("button")
    zoomIn.type = "button"
    zoomIn.textContent = "+"
    zoomIn.title = (options.labels && options.labels.zoomIn) || "放大"
    zoomIn.setAttribute("aria-label", zoomIn.title)
    const zoomOut = document.createElement("button")
    zoomOut.type = "button"
    zoomOut.textContent = "−"
    zoomOut.title = (options.labels && options.labels.zoomOut) || "缩小"
    zoomOut.setAttribute("aria-label", zoomOut.title)
    const reset = document.createElement("button")
    reset.type = "button"
    reset.textContent = "⌂"
    reset.title = (options.labels && options.labels.reset) || "重置视角"
    reset.setAttribute("aria-label", reset.title)
    controls.appendChild(zoomIn)
    controls.appendChild(zoomOut)
    controls.appendChild(reset)
    container.appendChild(controls)

    function size() {
      const rect = container.getBoundingClientRect()
      return { x: Math.max(rect.width, 1), y: Math.max(rect.height, 1) }
    }

    function toScreen(lat, lng) {
      const box = size()
      const center = projection.project(view.lat, view.lng, view.zoom)
      const point = projection.project(lat, lng, view.zoom)
      return {
        x: box.x / 2 + (point.x - center.x),
        y: box.y / 2 + (point.y - center.y),
      }
    }

    function fromScreen(x, y) {
      const box = size()
      const center = projection.project(view.lat, view.lng, view.zoom)
      return projection.unproject(
        center.x + (x - box.x / 2),
        center.y + (y - box.y / 2),
        view.zoom
      )
    }

    function drawBaseMap() {
      if (!baseImg) return
      const box = size()
      const w = projection.worldSize(view.zoom)
      const h = w * projection.aspect
      const center = projection.project(view.lat, view.lng, view.zoom)
      baseImg.style.width = w.toFixed(1) + "px"
      baseImg.style.height = h.toFixed(1) + "px"
      baseImg.style.left = (box.x / 2 - center.x).toFixed(1) + "px"
      baseImg.style.top = (box.y / 2 - center.y).toFixed(1) + "px"
    }

    function drawGrid() {
      const box = size()
      const degPerPx = 360 / (TILE * Math.pow(2, view.zoom))
      let step = GRID_STEPS[GRID_STEPS.length - 1]
      for (const candidate of GRID_STEPS) {
        if (candidate / degPerPx >= 110) {
          step = candidate
          break
        }
      }
      const nw = fromScreen(0, 0)
      const se = fromScreen(box.x, box.y)
      const decimals = step < 0.01 ? 3 : step < 1 ? 2 : 0
      const minor = step / 2

      minorLayer.textContent = ""
      gridLayer.textContent = ""
      crossLayer.textContent = ""

      // Half-step dotted lines sit between the solid major graticule lines.
      const firstMinorLng = Math.ceil(nw.lng / minor)
      for (let i = firstMinorLng; i * minor <= se.lng; i++) {
        if (i % 2 === 0) continue
        const x = toScreen(view.lat, i * minor).x
        minorLayer.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: box.y }))
      }
      const firstMinorLat = Math.floor(se.lat / minor)
      for (let i = firstMinorLat; i * minor <= nw.lat; i++) {
        if (i % 2 === 0) continue
        const y = toScreen(i * minor, view.lng).y
        minorLayer.appendChild(el("line", { x1: 0, y1: y, x2: box.x, y2: y }))
      }

      const lngPositions = []
      const firstLng = Math.ceil(nw.lng / step)
      for (let i = firstLng; i * step <= se.lng; i++) {
        const lng = i * step
        const x = toScreen(view.lat, lng).x
        lngPositions.push(x)
        gridLayer.appendChild(
          el("line", { x1: x, y1: 0, x2: x, y2: box.y, class: "lm-major" })
        )
        gridLayer.appendChild(
          el("line", { x1: x, y1: 0, x2: x, y2: 7, class: "lm-tick" })
        )
        gridLayer.appendChild(
          el(
            "text",
            { x: x + 6, y: 17, class: "lm-tick-label" },
            lng.toFixed(decimals) + "°E"
          )
        )
      }
      const latPositions = []
      const firstLat = Math.floor(se.lat / step)
      for (let i = firstLat; i * step <= nw.lat; i++) {
        const lat = i * step
        const y = toScreen(lat, view.lng).y
        latPositions.push(y)
        gridLayer.appendChild(
          el("line", { x1: 0, y1: y, x2: box.x, y2: y, class: "lm-major" })
        )
        gridLayer.appendChild(
          el("line", { x1: 0, y1: y, x2: 7, y2: y, class: "lm-tick" })
        )
        gridLayer.appendChild(
          el(
            "text",
            { x: 9, y: y - 5, class: "lm-tick-label" },
            lat.toFixed(decimals) + "°N"
          )
        )
      }

      // Small registration crosses at major intersections, clear of the ruler.
      lngPositions.forEach((x) => {
        latPositions.forEach((y) => {
          if (x < 20 || y < 24) return
          crossLayer.appendChild(
            el("path", {
              d: `M${(x - 3).toFixed(1)} ${y.toFixed(1)}h6M${x.toFixed(1)} ${(y - 3).toFixed(1)}v6`,
              class: "lm-cross",
            })
          )
        })
      })
    }

    function drawScale() {
      const kmPerPx = options.kmPerWorldPx
        ? options.kmPerWorldPx / Math.pow(2, view.zoom)
        : (40075.016686 * Math.cos((view.lat * Math.PI) / 180)) /
          (TILE * Math.pow(2, view.zoom))
      let chosen = SCALE_STEPS[0]
      for (const candidate of SCALE_STEPS) {
        if (candidate / kmPerPx <= 112) chosen = candidate
      }
      scaleBar.style.width = (chosen / kmPerPx).toFixed(0) + "px"
      scaleLabel.textContent =
        chosen >= 1 ? chosen + " km" : chosen * 1000 + " m"
    }

    function drawLines() {
      lineLayer.textContent = ""
      lines.forEach(function (line) {
        const points = line.points
          .map(function (pair) {
            const p = toScreen(pair[0], pair[1])
            return p.x.toFixed(1) + "," + p.y.toFixed(1)
          })
          .join(" ")
        const attrs = {
          points: points,
          stroke: line.color || "#9acd32",
          "stroke-opacity": line.opacity !== undefined ? line.opacity : 0.6,
          "stroke-width": line.weight || 3,
        }
        lineLayer.appendChild(
          el("polyline", Object.assign({ class: "lm-line-glow" }, attrs))
        )
        lineLayer.appendChild(el("polyline", attrs))
      })
    }

    function drawReferences() {
      refLayer.textContent = ""
      references.forEach(function (ref) {
        const p = toScreen(ref.lat, ref.lng)
        const group = el("g", {
          class: ref.city ? "lm-city" : ref.labelClass || "lm-station",
        })
        if (ref.city) {
          group.appendChild(
            el("circle", { cx: p.x, cy: p.y, r: 6, class: "lm-city-ring" })
          )
          group.appendChild(
            el("circle", { cx: p.x, cy: p.y, r: 2.2, class: "lm-city-dot" })
          )
        } else {
          group.appendChild(el("circle", { cx: p.x, cy: p.y, r: 3.5 }))
        }
        if (ref.name) {
          group.appendChild(
            el("text", { x: p.x + (ref.city ? 10 : 6), y: p.y + 3 }, ref.name)
          )
        }
        refLayer.appendChild(group)
      })
    }

    function drawMarkers() {
      markers.forEach(function (entry) {
        const p = toScreen(entry.hall.lat, entry.hall.lng)
        const scaleFactor = entry.hall.chosen ? 0.94 : 0.8
        entry.element.setAttribute(
          "transform",
          `translate(${(p.x - 16).toFixed(1)} ${(p.y - 16).toFixed(1)}) scale(${scaleFactor})`
        )
      })
    }

    function render() {
      svg.setAttribute("viewBox", `0 0 ${size().x} ${size().y}`)
      if (baseImg) {
        drawBaseMap()
        minorLayer.textContent = ""
        gridLayer.textContent = ""
        crossLayer.textContent = ""
      } else {
        drawGrid()
      }
      drawScale()
      drawLines()
      drawReferences()
      drawMarkers()
      listeners.forEach((cb) => cb())
    }

    function stopAnimation() {
      if (animation !== null) {
        cancelAnimationFrame(animation)
        animation = null
      }
    }

    function setView(lat, lng, zoom, animate) {
      stopAnimation()
      const targetZoom = clamp(
        zoom !== undefined ? zoom : view.zoom,
        minZoom,
        maxZoom
      )
      const target = { lat: lat, lng: lng, zoom: targetZoom }
      if (!animate) {
        view.lat = target.lat
        view.lng = target.lng
        view.zoom = target.zoom
        render()
        return
      }
      const start = { lat: view.lat, lng: view.lng, zoom: view.zoom }
      const duration = 600
      const started = performance.now()
      function frame(now) {
        const t = clamp((now - started) / duration, 0, 1)
        const eased = 1 - Math.pow(1 - t, 3)
        view.lat = start.lat + (target.lat - start.lat) * eased
        view.lng = start.lng + (target.lng - start.lng) * eased
        view.zoom = start.zoom + (target.zoom - start.zoom) * eased
        render()
        if (t < 1) {
          animation = requestAnimationFrame(frame)
        } else {
          animation = null
        }
      }
      animation = requestAnimationFrame(frame)
    }

    // Returns the view centre that places (lat, lng) at (dx, dy) from the
    // container centre — used to keep a hall clear of the floating list.
    function offsetCenter(lat, lng, dx, dy, zoom) {
      const z = clamp(zoom !== undefined ? zoom : view.zoom, minZoom, maxZoom)
      const p = projection.project(lat, lng, z)
      return projection.unproject(p.x - dx, p.y - dy, z)
    }

    function addMarker(hall, onSelect) {
      const group = el("g", {
        class: "hall-dot",
        role: "button",
        tabindex: "0",
        "aria-label": hall.name,
      })
      if (hall.lang) group.setAttribute("lang", hall.lang)
      group.appendChild(
        el("circle", { cx: 16, cy: 16, r: 12, class: "lm-halo" })
      )
      group.appendChild(el("path", { d: STAR_PATH }))
      markerLayer.appendChild(group)
      const entry = {
        hall: hall,
        element: group,
        getElement: () => group,
        setChosen(chosen) {
          hall.chosen = Boolean(chosen)
          group.classList.toggle("is-chosen", hall.chosen)
          drawMarkers()
        },
        setVisited(visited) {
          hall.visited = Boolean(visited)
          group.classList.toggle("is-visited", hall.visited)
          drawMarkers()
        },
        refresh() {
          group.classList.toggle("is-chosen", Boolean(hall.chosen))
          group.classList.toggle("is-visited", Boolean(hall.visited))
          drawMarkers()
        },
      }
      group.addEventListener("click", (event) => {
        event.stopPropagation()
        onSelect(hall.name)
      })
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect(hall.name)
        }
      })
      markers.push(entry)
      entry.refresh()
      return entry
    }

    function addPolyline(points, style) {
      lines.push(Object.assign({ points: points }, style || {}))
      drawLines()
    }

    function addReference(ref) {
      references.push(ref)
      drawReferences()
    }

    zoomIn.addEventListener("click", () => {
      setView(view.lat, view.lng, Math.round(view.zoom + 1), true)
    })
    zoomOut.addEventListener("click", () => {
      setView(view.lat, view.lng, Math.round(view.zoom - 1), true)
    })
    reset.addEventListener("click", () => {
      setView(home.lat, home.lng, home.zoom, true)
    })

    svg.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault()
        stopAnimation()
        const delta = event.deltaY < 0 ? 0.5 : -0.5
        view.zoom = clamp(view.zoom + delta, minZoom, maxZoom)
        render()
      },
      { passive: false }
    )

    svg.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".hall-dot")) return
      stopAnimation()
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        center: projection.project(view.lat, view.lng, view.zoom),
      }
      svg.classList.add("is-dragging")
      svg.setPointerCapture(event.pointerId)
    })
    svg.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      const next = projection.unproject(
        drag.center.x - dx,
        drag.center.y - dy,
        view.zoom
      )
      view.lat = next.lat
      view.lng = next.lng
      render()
    })
    function endDrag(event) {
      if (!drag || drag.id !== event.pointerId) return
      drag = null
      svg.classList.remove("is-dragging")
    }
    svg.addEventListener("pointerup", endDrag)
    svg.addEventListener("pointercancel", endDrag)

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => render()).observe(container)
    } else {
      window.addEventListener("resize", render)
    }

    const api = {
      setView: setView,
      offsetCenter: offsetCenter,
      addMarker: addMarker,
      addPolyline: addPolyline,
      addReference: addReference,
      getContainer: () => container,
      getSize: size,
      latLngToContainerPoint: (pair) => toScreen(pair[0], pair[1]),
      onViewChange: (cb) => listeners.push(cb),
      invalidateSize: render,
      render: render,
    }
    render()
    return api
  }

  window.LocalMap = {
    create: create,
    chinaStandardProjection: chinaStandardProjection,
    eastAsiaStandardProjection: eastAsiaStandardProjection,
    japanOutlineProjection: japanOutlineProjection,
    koreaOutlineProjection: koreaOutlineProjection,
  }
})()
