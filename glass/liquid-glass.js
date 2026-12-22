/* Liquid Glass • standalone browser adapter. Import once, apply after mount. */
(() => {
  'use strict';
  if (typeof window === 'undefined' || window.LiquidGlass?.apply) return;
  const instances = new WeakMap();
  const defaults = { blur: 2, distortion: 7 };
  const clamp = (n, max = 10) => Math.max(0, Math.min(max, n));
  const limited = (n, key) => {
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError(key+' must be a finite number');
    return clamp(n);
  };
  function parse(input) {
    if (typeof input !== 'string') throw new TypeError('Use a labelled string');
    const result = {};
    const pattern = /(?:^|[^\p{L}])(мутност(?:ью|[ьи])|(?:размыти|искажени|преломлени)(?:ем|[еяиюй])|blur|frost|distortion|refraction)\s*(?:стекла\s*)?(?:[:=—–]\s*)?(?:(?:на|до)\s*)?(-?\d+(?:[.,]\d+)?)\s*(%|\/\s*10\b)?/giu;
    for (const [,word,n,unit] of input.matchAll(pattern)) {
      const name = /^(мут|разм|blur|frost)/i.test(word) ? 'blur' : 'distortion';
      result[name] = clamp(Number(n.replace(',','.')) / (unit==='%' ? 10 : 1));
    }
    if (!Object.keys(result).length) throw new TypeError('Укажите мутность или искажение от 0 до 10');
    return result;
  }
  const canvas = () => document.createElement('canvas');
  const svg = (tag,attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,v] of Object.entries(attrs)) node.setAttribute(key,String(v));
    return node;
  };
  let serial = 0;
  const prefix = 'lg-optics-'+Math.random().toString(36).slice(2,9)+'-';
  const nativeMap = typeof CSS !== 'undefined' && CSS.supports('backdrop-filter','url("#lg")') &&
    (/Chrome|Chromium|Edg\//.test(navigator.userAgent) || navigator.userAgentData?.brands.some(b=>b.brand==='Chromium'));

  // Resolve corner lengths independently. Percentage circles and very large
  // pill radii are common on buttons. Respect CSS's adjacent radius limits.
  function corners(el,w,h) {
    const style = getComputedStyle(el);
    const radii = ['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>{
      const [x,y=x] = style['border'+side+'Radius'].split(' ');
      const px = (s,span) => s.endsWith('%') ? span*parseFloat(s)/100 : parseFloat(s)||0;
      return Math.min(px(x,w),px(y,h));
    });
    const [a,b,c,d]=radii;
    const factor=Math.min(1,w/(a+b),h/(b+c),w/(c+d),h/(a+d));
    return radii.map(r=>r*factor);
  }

  // Inverse ray offsets packed into R and G, shared by SVG and Canvas.
  function makeMap(w,h,radii,scale) {
    const W=Math.max(2,Math.round(w*scale)), H=Math.max(2,Math.round(h*scale));
    const map=canvas(); map.width=W; map.height=H;
    const ctx=map.getContext('2d');
    const image=ctx.createImageData(W,H), pixels=image.data;
    const size=Math.min(w,h)*.5, reach=Math.min(118,1.55*size);
    const bevel=Math.min(46,size*.46);
    for (let j=0,n=0;j<H;j++) {
      const y=(j+.5)*h/H-h/2;
      for(let i=0;i<W;i++,n+=4) {
        const x=(i+.5)*w/W-w/2;
        const r=radii[y<0?(x<0?0:1):(x<0?3:2)];
        const qx=Math.abs(x)-w/2+r, qy=Math.abs(y)-h/2+r;
        const a=Math.max(qx,0), b=Math.max(qy,0), len=Math.sqrt(a*a+b*b);
        const nx=Math.sign(x)*(len?a/len:qx>qy?1:0);
        const ny=Math.sign(y)*(len?b/len:qx>qy?0:1);
        const inset=r-len-Math.min(0,Math.max(qx,qy));
        const t=clamp(1-inset/bevel,1);
        const bend=.83*t*t*t;
        const center=.13*(1-t*t);
        pixels[n]   = 127.5*(1-nx*bend-center*x/(w/2));
        pixels[n+1] = 127.5*(1-ny*bend-center*y/(h/2));
        pixels[n+3] = 255;
      }
    }
    ctx.putImageData(image,0,0);
    return {map,W,H,reach,pixels};
  }

  function svgEffect(el) {
    const id=prefix+(++serial);
    const root=svg('svg',{'aria-hidden':true,focusable:false,width:0,height:0});
    root.style.cssText='position:absolute;top:0;left:0;pointer-events:none;overflow:hidden;';
    const filter=svg('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
    const src=svg('feImage',{x:0,y:0,width:'100%',height:'100%',preserveAspectRatio:'none',result:'rays'});
    const shift=svg('feDisplacementMap',{in:'SourceGraphic',in2:'rays',xChannelSelector:'R',yChannelSelector:'G'});
    filter.append(src,shift); root.append(filter);
    const tree=el.getRootNode();
    (tree instanceof ShadowRoot ? tree : document.body).append(root);
    let current;
    return {
      set(map,amplitude,w,h) {
        if (current!==map) {
          // Percentage lengths on feImage can resolve to the zero-sized SVG
          // viewport and turn the whole map into a constant translation.
          src.setAttribute('width',w);
          src.setAttribute('height',h);
          src.setAttribute('href',map.toDataURL());
          current=map;
        }
        shift.setAttribute('scale',String(amplitude*2));
        return 'url("#'+id+'")';
      },
      remove:()=>root.remove()
    };
  }

  // For a known background, project only the element's rectangle. This mode
  // doesn't take screenshots of the DOM and doesn't require SVG backdrop support.
  function projected(el) {
    const pane=document.createElement('span'), out=canvas(), tile=canvas();
    const result=out.getContext('2d'), ctx=tile.getContext('2d',{willReadFrequently:true});
    pane.className='lg-surface'; pane.setAttribute('aria-hidden','true');
    if (getComputedStyle(el).position==='static') el.setAttribute('data-lg-anchor','');
    pane.append(out); el.append(pane);
    let frame;
    return {
      remove(){pane.remove(); el.removeAttribute('data-lg-anchor');},
      draw(source,geo,amplitude,sigma) {
        const {W,H,pixels}=geo, area=pane.getBoundingClientRect(), box=source.getBoundingClientRect();
        const iw=source.naturalWidth||source.width, ih=source.naturalHeight||source.height;
        if (!iw || !ih || !box.width || !box.height || !area.width || !area.height) return;
        let sx=box.width/iw, sy=box.height/ih;
        if (getComputedStyle(source).objectFit==='cover') sx=sy=Math.max(sx,sy);
        const ox=box.left+(box.width-iw*sx)/2, oy=box.top+(box.height-ih*sy)/2;
        const down=Math.max(1,2*sigma*W/area.width);
        tile.width=Math.max(2,Math.round(W/down)); tile.height=Math.max(2,Math.round(H/down));
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(source,(area.left-ox)/sx,(area.top-oy)/sy,area.width/sx,area.height/sy,
                      0,0,tile.width,tile.height);
        const raw=ctx.getImageData(0,0,tile.width,tile.height).data;
        if (out.width!==W || out.height!==H || !frame) {
          out.width=W; out.height=H;
          frame=result.createImageData(W,H);
        }
        const data=frame.data, tw=tile.width, th=tile.height;
        const rx=amplitude*tw/area.width, ry=amplitude*th/area.height;
        for (let j=0,n=0;j<H;j++) {
          const v0=(j+.5)*th/H-.5;
          for(let i=0;i<W;i++,n+=4) {
            const u=clamp((i+.5)*tw/W-.5+(pixels[n]/127.5-1)*rx,tw-1.001);
            const v=clamp(v0+(pixels[n+1]/127.5-1)*ry,th-1.001);
            const x=u|0,y=v|0,fx=u-x,fy=v-y,top=(x+y*tw)*4,bot=top+tw*4;
            for (let k=0;k<4;k++) {
              const a=raw[top+k]*(1-fx)+raw[top+k+4]*fx;
              const b=raw[bot+k]*(1-fx)+raw[bot+k+4]*fx;
              data[n+k]=a+(b-a)*fy;
            }
          }
        }
        result.putImageData(frame,0,0);
      }
    };
  }

  function apply(el,options={}) {
    if (!(el instanceof HTMLElement)) throw new TypeError('Pass an HTMLElement');
    const prior=instances.get(el);
    if (prior) return prior.update(options);
    const opts={...defaults,source:null};
    let frame=0, geometry, key, effect, overlay, disposed=false, sourceFailed=false;
    const media=matchMedia('(prefers-reduced-transparency: reduce), (forced-colors:active)');
    const previous=el.style.getPropertyValue('--lg-filter');
    const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(refresh)};
    const observer=window.ResizeObserver && new ResizeObserver(schedule);
    function removeOverlay() {
      overlay?.remove(); overlay=null;
    }
    function listen(source,add) {
      if (!source) return;
      const fn=add?'addEventListener':'removeEventListener';
      observer?.[add?'observe':'unobserve'](source);
      source[fn]('load',schedule);
      window[fn]('scroll',schedule,true);
    }
    function refresh() {
      cancelAnimationFrame(frame); frame=0;
      if (disposed || !el.isConnected || media.matches) return;
      const w=el.offsetWidth,h=el.offsetHeight;
      if(!w||!h) return;
      const {source,blur,distortion}=opts;
      const sigma=24*(blur/10)**1.65;
      let filter='blur('+sigma.toFixed(3)+'px) saturate(1.12)';
      const useSource=source && !sourceFailed && (!(source instanceof HTMLImageElement) || source.naturalWidth);
      if (useSource || (nativeMap && distortion>0)) {
        const radii=corners(el,w,h);
        const scale=Math.min(useSource?1.5:1,devicePixelRatio||1,Math.sqrt(520000/(w*h)),2048/Math.max(w,h));
        const next=[w,h,...radii,scale].join(',');
        if (key!==next) {
          geometry=makeMap(w,h,radii,scale);
          key=next;
        }
        const amplitude=geometry.reach*distortion/10;
        if (useSource) {
          el.dataset.lgMaterial='source';
          overlay ||= projected(el);
          try {
            overlay.draw(source,geometry,amplitude,sigma);
            return;
          } catch (err) {
            sourceFailed=true;
            removeOverlay();
            console.warn('Liquid Glass: source unavailable. Using the page backdrop.',err);
          }
        }
        if (nativeMap && distortion>0) {
          effect ||= svgEffect(el);
          filter=effect.set(geometry.map,amplitude,w,h)+' '+filter;
        }
      }
      removeOverlay();
      el.dataset.lgMaterial=nativeMap && distortion>0?'dom':'basic';
      el.style.setProperty('--lg-filter',filter);
    }
    const api={
      get settings(){return {blur:opts.blur,distortion:opts.distortion}},
      get mode(){return media.matches?'solid':el.dataset.lgMaterial},
      refresh,
      update(input={}) {
        if (disposed) throw new Error('Instance destroyed');
        const patch=typeof input==='string'?parse(input):input;
        const next={...opts};
        for(const k of ['blur','distortion']) if(patch[k]!==undefined) next[k]=limited(patch[k],k);
        if ('source' in patch && patch.source!==opts.source) {
          const s=patch.source;
          if(s!=null && !(s instanceof HTMLImageElement || s instanceof HTMLCanvasElement))
            throw new TypeError('Source must be an image or canvas');
          if(s && (s===el || el.contains(s) || /^(INPUT|IMG|TEXTAREA|SELECT|VIDEO|CANVAS|IFRAME|BR|HR|AUDIO|OBJECT)$/.test(el.tagName)))
            throw new TypeError('Use a separate glass wrapper and a background behind it');
          listen(opts.source,false);
          removeOverlay();
          sourceFailed=false;
          next.source=s;
          listen(s,true);
        }
        Object.assign(opts,next);
        refresh();
        return api;
      },
      destroy() {
        if (disposed) return;
        disposed=true;
        cancelAnimationFrame(frame);
        listen(opts.source,false);
        observer?.disconnect(); effect?.remove(); removeOverlay();
        media.removeEventListener('change',schedule);
        window.removeEventListener('resize',schedule);
        el.removeAttribute('data-lg-material');
        if(previous) el.style.setProperty('--lg-filter',previous);
        else el.style.removeProperty('--lg-filter');
        instances.delete(el);
      }
    };
    instances.set(el,api);
    observer?.observe(el);
    media.addEventListener('change',schedule);
    window.addEventListener('resize',schedule);
    el.dataset.lgMaterial='basic';
    try {return api.update(options)} catch(err) {api.destroy();throw err}
  }
  window.LiquidGlass=Object.freeze({apply,parse});
})();
