// 下班。到家。两个词之间的这段路，拉开以后可以走进去。来的人往前翻，他就往前走，每走一段，换一个人。
const query = new URLSearchParams(location.search)
const lang = query.get('lang') || (/^zh|^ja/.test(navigator.language) ? 'zh' : 'en')
const zh = lang !== 'en', WAY = zh ? -1 : 1
document.documentElement.lang = zh ? 'zh-Hans' : 'en'
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = id => document.getElementById(id)
const { sin, cos, abs, min, max, floor, PI } = Math, TAU = PI * 2
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, x) => a + (b - a) * x
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
const pop = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3) * (1 - 1.6 * x) } // 冒出来，稍稍过头再站稳
const hash = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x) }
const noise = x => { const i = floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)) }
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const mix = (a, b, x) => a.map((v, i) => lerp(v, b[i], x))

// ---- 几辈子。天、水天相接处、对岸、脚下
const LIFE = [
  { id: 'clerk', c: ['#c3c5c4', '#dfded9', '#a3a6a6', '#4a4e4f'], hill: .1, grass: .25 },
  { id: 'singer', c: ['#2b0a3c', '#ff5a36', '#3d0c34', '#17050f'], hill: .3, grass: 0, lit: 1 },
  { id: 'bird', c: ['#d3def0', '#fbf8f1', '#9db2e0', '#2246a3'], hill: .3, grass: 0, foot: 1 },
  { id: 'captain', c: ['#06506b', '#ffd98c', '#0d5a70', '#052a38'], hill: 0, grass: 0, lit: 1, low: .62 },
  { id: 'pair', c: ['#ab8bd3', '#ffd5c4', '#d184a8', '#5b2547'], hill: .55, grass: .8 },
  { id: 'moon', c: ['#070a28', '#4341b4', '#191b58', '#c0bedb'], hill: 0, grass: 0, lit: 1, dry: 1 },
  { id: 'doze', c: ['#7ba6c4', '#ffe6cf', '#6d8fae', '#2d5f85'], hill: .25, grass: 0 },
  { id: 'child', c: ['#ee8a2c', '#ffe894', '#c26a22', '#6d3410'], hill: .5, grass: 1 },
  { id: 'all', c: ['#130f3f', '#b93c86', '#241646', '#0b0818'], hill: .4, grass: .6, lit: 1 },
].map(l => ({ ...l, c: l.c.map(hex), el: $(l.id), from: 0, at: 0 }))
const N = LIFE.length - 1
const CORAL = hex('#ff5a36'), TEAL = hex('#16a0a6'), PINK = hex('#f07fae'), VIOLET = hex('#6c5cf2'), GOLD = hex('#ffbf37'), CREAM = hex('#fff3dc'), INK = hex('#171a20'), LAPIS = hex('#2a52b8'), AT = Object.fromEntries(LIFE.map((l, i) => [l.id, i]))
const FIVE = [CORAL, GOLD, TEAL, VIOLET, PINK]
const BIG = { singer: 1.34, bird: 1.12, captain: 1.16, pair: 1.16, moon: .74, child: 1.1, all: .92 } // 有的人离得近，有的人只剩一个小点
const PAPER = [231, 231, 226]

let W, H, S, EM, TALL, LEN, L = 1, HOME = 1, X0 = 0, tilt = 0
const cv = $('c'), ink = cv.getContext('2d'), dim = document.createElement('canvas'), glow = dim.getContext('2d')
let g = ink
function measure() {
  const d = min(devicePixelRatio || 1, 2), e = min(d, 1.5)
  W = $('stage').clientWidth; H = $('stage').clientHeight
  const p = gl ? e : d
  cv.width = W * p; cv.height = H * p; ink.setTransform(p, 0, 0, p, 0, 0)
  dim.width = W * .6; dim.height = H * .6; glow.setTransform(.6, 0, 0, .6, 0, 0)
  paper.width = W * e; paper.height = H * e; paper.scale = e
  S = clamp(H / 900, .7, 1.2); EM = parseFloat(getComputedStyle($('a')).fontSize); TALL = 150 * S
}
const HY = () => H * .605
const ground = k => H * .742 + (sin(k / 173) * 2.6 + sin(k / 71 + 1.3) * 1.2) * S + tilt * (k - man.k)

// ---- 一张纸。颜色从他脚下洇开，把上一辈子盖过去
const paper = $('w'), gl = query.has('nogl') ? null : paper.getContext('webgl', { antialias: false })
const FRAG = `precision highp float;
uniform vec2 R,org; uniform float D,mid,dir,now,xl,xr,show,S,hy,wy,seam,row,front,fest,tilt,mk,ha,hb,la,lb,wa,wb,boat; uniform vec3 pa[4],pb[4],five[5]; uniform sampler2D ink,light;
const vec3 PAPER=vec3(.906,.906,.886);
float h1(float n){return fract(sin(n*12.71+1.7)*4375.853);}
float h2(vec2 p){p=fract(p*vec2(.12334,.45621));p+=dot(p,p.yx+45.32);return fract((p.x+p.y)*p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .54*n2(p)+.29*n2(p*2.07+7.3)+.17*n2(p*4.3+19.1);}
float fibre(vec2 p){float a=0.;for(int i=0;i<4;i++){float g=.35+float(i)*.83,c=cos(g),s=sin(g);vec2 q=vec2(c*p.x-s*p.y,s*p.x+c*p.y);q.y+=5.*n2(q*.017+float(i)*9.);a=max(a,smoothstep(.87,1.,n2(q*vec2(.021,.55)+float(i)*37.)));}return a;}
float ground(float k){return wy+(sin(k/173.)*2.6+sin(k/71.+1.3)*1.2)*S+tilt*(k-mk);}
vec3 ab(vec3 c,vec3 on){return max(-log(max(c,.004)/on),0.);}
vec3 wheel(float x){vec3 c=vec3(0.);for(int i=0;i<5;i++)c+=five[i]*max(0.,1.-abs(mod(x-float(i)+2.5,5.)-2.5));return c;}
vec3 evening(float k,vec2 p){
  float y=p.y; vec2 q=vec2(k,y); float T=n2(q*.93)*.55+n2(q*.41)*.45,F=fibre(q),Wa=fbm(q*vec2(.0021,.0052)),G=fbm(q*.05);
  // 洇开的边
  float far=distance(p*vec2(1.,1.15),org*vec2(1.,1.15))+((fbm(q*.0068)-.5)*330.+(n2(q*.045)-.5)*34.)*S-front, m=0.,rim=0.;
  if(front>0.){m=1.-smoothstep(-7.*S,5.*S,far);float drop=smoothstep(.79,.82,n2(q*.036+11.))*(1.-smoothstep(10.*S,210.*S,far));m=max(m,drop);rim=exp(-far*far/(130.*S*S))+.35*exp(-max(-far,0.)/(46.*S))*step(far,0.);}
  vec3 top=mix(pa[0],pb[0],m),hor=mix(pa[1],pb[1],m),bank=mix(pa[2],pb[2],m),near=mix(pa[3],pb[3],m); float hill=mix(ha,hb,m),low=mix(la,lb,m),wet=1.-mix(wa,wb,m);
  float below=smoothstep(hy-1.,hy+2.,y)*wet,ym=y<hy?y:2.*hy-y,yy=(ym+(Wa-.5)*130.*S)/hy;
  vec3 c=mix(top,hor,smoothstep(low,1.03,yy));
  if(fest>0.){float v=k*.0016+ym/hy*1.7+fbm(q*vec2(.0016,.0034))*2.6;vec3 f=wheel(v+now*.02);c=mix(c,f,fest*m*(.30+.50*smoothstep(.15,.95,yy))*smoothstep(.25,.62,fbm(q*vec2(.0023,.006)+4.)));}
  c=mix(c,mix(hor,top,.22+.62*smoothstep(hy,wy+60.*S,y+(Wa-.5)*60.)),below*(1.-.45*fest*m));
  float dark=1.-dot(c,vec3(.3,.55,.15));
  float dry=smoothstep(.52,.86,n2(vec2(k*.0055+now*.05,y*.31))*.7+.3*T)*below*(1.-smoothstep(wy-6.,wy,y));
  vec3 A=ab(c,vec3(1.)); c=exp(-A*(1.+(.46*(G-.5)+.36*(Wa-.5)+.24*(T-.5))*mix(1.,.5,dark)-.30*dry-.03*F+.55*rim));
  // 对岸
  float u=k/(33.*S),ci=floor(u),f=u-ci,hh=mix(h1(ci),h1(ci+1.),smoothstep(.12,.88,f)); hh*=.35+.9*n2(vec2(k*.0031,6.));
  float tp=hy-(2.5+17.*hh+6.*n2(vec2(k*.043,4.)))*S*hill*1.6,jag=(n2(q*vec2(.11,.3))-.5)*5.*S;
  float e=smoothstep(tp-2.*S,tp+2.6*S,y+jag)*(1.-smoothstep(hy-1.,hy+2.5,y))*min(1.,hill*5.);
  c=mix(c,bank*(1.+.25*(T-.5)),e*.92);
  // 水里的倒影
  float gy=ground(k);
  if(y>hy&&y<gy){float dy=y-hy;vec2 s=vec2(p.x+(n2(vec2(k*.018,y*.22-now*1.1))-.5)*(7.+dy*.30)*S,hy-dy*1.25)/R;float gap=(1.-boat*(1.-smoothstep(200.,270.,abs(k-mk)/S)))*(.35+.65*smoothstep(.30,.62,n2(vec2(k*.02+now*.05,y*.33))));
    vec4 r=texture2D(ink,s);c=mix(c,r.rgb/max(r.a,.01),r.a*.5*gap*wet);vec3 l=texture2D(light,s).rgb+.7*texture2D(light,vec2(s.x,(hy-dy*.5)/R.y)).rgb;c=1.-(1.-c)*(1.-min(l*.8*gap*wet,1.));}
  // 他脚下的一道
  float d=(y-gy)/(165.*S),edge=smoothstep(-1.1,1.1,y-gy+(n2(vec2(k*.27,5.))-.5)*2.2);
  float fade=1.-smoothstep(.10,1.05,d+.95*(fbm(vec2(k*.0035,y*.021))-.5)),st=n2(vec2(k*.0042,y*.36));
  float hair=smoothstep(.12+.62*clamp(d,0.,1.),.42+.62*clamp(d,0.,1.),st+.22*T);
  c=mix(c,near*(1.+.30*(G-.5)+.2*(T-.5)),min(1.,edge*fade*hair*(.80+.3*st+.4*exp(-max(d,0.)*16.))));
  return c;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;
  float el=xl+(n2(vec2(p.y*.9,3.))-.5)*.7+(n2(vec2(p.y*.008,3.))-.5)*1.6, er=xr+(n2(vec2(p.y*.9,8.))-.5)*.7+(n2(vec2(p.y*.008,8.))-.5)*1.6;
  bool left=p.x<.5*(el+er); vec2 q=left?vec2(p.x-xl+4000.,p.y):vec2(p.x-xr+9000.,p.y);
  float T=n2(q*.93)*.55+n2(q*.41)*.45,F=fibre(q);
  vec3 page=PAPER*(1.-.045*(T-.35)-.02*(fbm(q*.012)-.5)+.035*F);
  // 合着的时候，缝里漏出来的颜色
  float cx=p.x-R.x*.5,yy=p.y/R.y,band=smoothstep(row-.09,row+.10,yy)*(1.-smoothstep(row+.20,row+.44,yy));
  if(seam*band>.001){vec3 leak=wheel(yy*8.-now*.22+n2(vec2(yy*9.,now*.15))*1.5);
    float soak=band*(5.+46.*pow(n2(vec2(yy*10.,now*.13)),1.6)+16.*n2(vec2(yy*31.,now*.2+4.))),reach=abs(cx)+(fbm(p*.045+vec2(0.,now*.03))-.5)*34.+(n2(p*.31)-.5)*5.,wash=1.-smoothstep(soak-9.,soak+3.,reach),lip=exp(-pow((reach-soak+4.)/4.5,2.));
    page=mix(page,page*mix(vec3(1.),leak,.9),seam*(wash*(.42+.40*exp(-abs(cx)/16.)+.35*(fbm(p*.06)-.5))+.30*lip*wash));page=mix(page,leak*1.02,seam*band*exp(-cx*cx/3.2));}
  float inside=smoothstep(el-.6,el+.6,p.x)*(1.-smoothstep(er-.6,er+.6,p.x))*show;
  vec3 c=page; float k=mid+dir*(p.x-R.x*.5); vec2 z=vec2(k,p.y);
  if(inside>.001){vec3 e=evening(k,p);float s=min(p.x-el,er-p.x);e*=1.-.42*exp(-max(s,0.)/7.);c=mix(page,e,inside);}
  // 人和物都印在同一张纸上
  float a=n2(z*.42),b=n2(z*.42+50.); vec2 o=(p+(vec2(a,b)-.5)*1.9*S)/R; vec4 i=texture2D(ink,o); float gr=n2(z*.93)*.5+n2(z*.13)*.5;
  c=c*(1.-i.a)+i.rgb*(1.+.34*(gr-.5));
  vec3 l=texture2D(light,p/R).rgb; c=1.-(1.-c)*(1.-min(l,1.)*(.86+.28*gr));
  c+=(h2(gl_FragCoord.xy*1.37)-.5)*.012;
  gl_FragColor=vec4(c,1.);
}`
let U = null
if (gl) {
  const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr)
  if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    for (const [i, n] of ['ink', 'light'].entries()) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(gl.getUniformLocation(pr, n), i)
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    }
    const seen = {}; U = n => seen[n] ??= gl.getUniformLocation(pr, n)
    cv.style.display = 'none'
  }
}
function brush(now, l, r, show, seam, i, front) {
  const A = LIFE[i], B = LIFE[min(i + 1, N)], v = c => c.flatMap(a => a.map(x => x / 255))
  gl.viewport(0, 0, paper.width, paper.height)
  gl.uniform2f(U('R'), W, H); gl.uniform2f(U('org'), X(man.k), ground(man.k) - TALL * .35)
  const u = { D: paper.scale, mid, dir: WAY, now, xl: l, xr: r, show, S, hy: HY(), wy: H * .742, seam, row: !zh || W <= 760 ? .45 : .25, front: front * Math.hypot(W, H) * 1.05, fest: i + 1 === N ? 1 : i === N ? 1 : 0, tilt, mk: man.k, ha: A.hill, hb: B.hill, la: A.low || .1, lb: B.low || .1, wa: A.dry || 0, wb: B.dry || 0, boat: A.id === 'doze' ? 1 - ss(0, .3, front) : B.id === 'doze' ? ss(0, .1, front) : 0 }
  if (i === N) { u.front = 1e5; u.fest = 1 - .86 * spent }
  for (const n in u) gl.uniform1f(U(n), u[n])
  gl.uniform3fv(U('pa[0]'), v(A.c)); gl.uniform3fv(U('pb[0]'), v(B.c)); gl.uniform3fv(U('five[0]'), v(FIVE))
  gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dim)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}
function plain(l, r, show, i, front) { // 没有 WebGL 的时候，还是同一段路，少几道笔触
  g = ink; g.save(); g.globalCompositeOperation = 'destination-over'
  if (show > 0) {
    const c = LIFE[i].c.map((a, n) => mix(a, LIFE[min(i + 1, N)].c[n], clamp(front * 1.6))), f = g.createLinearGradient(0, 0, 0, H)
    f.addColorStop(0, rgb(c[0])); f.addColorStop(.6, rgb(c[1])); f.addColorStop(.61, rgb(mix(c[1], c[0], .3))); f.addColorStop(.75, rgb(mix(c[1], c[0], .7))); f.addColorStop(1, rgb(c[0]))
    g.globalAlpha = show; g.fillStyle = rgb(c[3]); g.beginPath(); g.moveTo(l, H); for (let x = l; x <= r + 9; x += 9) g.lineTo(min(x, r), ground(mid + WAY * (x - W / 2))); g.lineTo(r, H * .84); g.lineTo(l, H * .84); g.fill()
    g.fillStyle = f; g.fillRect(l, 0, r - l, H)
  } else FIVE.forEach((c, n) => { g.fillStyle = rgb(c); g.fillRect(W / 2 - 1, H * ((!zh || W <= 760 ? .42 : .22) + .07 * n), 2, H * .07) })
  g.globalAlpha = 1; g.fillStyle = rgb(PAPER); g.fillRect(0, 0, W, H); g.restore()
  g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(dim, 0, 0, W, H); g.restore()
}

// 中文从右往左读，他就从右往左走。英文反过来。
let mid = 0
const X = k => W / 2 + WAY * (k - mid)
const man = { k: 0, face: 1, stop: 1, there: 1 }

// ---- 人。以身高为一，面朝右，脚在原点
function stroke(w, ...p) { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
function shape(col, f) { g.fillStyle = col; g.beginPath(); f(); g.fill() }
const oval = (x, y, a, b, r = 0) => { g.moveTo(x + a * cos(r), y + a * sin(r)); g.ellipse(x, y, a, b, r, 0, TAU) }
function rig(x, y, h, o) {
  const { ph = 0, dir = 1, go = 0, col, a = 1, amp = .42, fat = 1, head = 1, lean = 0, bend = .25 } = o
  g.save(); g.translate(x, y); g.scale(dir * h, h); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'
  g.translate(0, .022 * go * abs(sin(ph)))
  const arm = (p, set) => {
    const s = set ? set[0] : lerp(-.03, .62 * amp * sin(p), go), e = set ? set[1] : bend + .2 * go, sx = .004, sy = -.772
    const ex = sx + .165 * sin(s), ey = sy + .165 * cos(s), hx = ex + .155 * sin(s + e), hy = ey + .155 * cos(s + e)
    g.strokeStyle = o.sleeve || col; stroke(.062 * fat, sx, sy, ex, ey); stroke(.05 * fat, ex, ey, hx, hy); return [hx, hy]
  }
  const leg = (p, n) => {
    const t = lerp(o.legs ? o.legs[n][0] : n ? -.09 : .1, amp * sin(p) + .04, go), kn = lerp(o.legs ? o.legs[n][1] : .02, .1 + .95 * max(0, cos(p + .35)) * (amp / .42), go)
    const kx = .235 * sin(t), ky = -.47 + .235 * cos(t), q = t - kn, ax = kx + .222 * sin(q), ay = ky + .222 * cos(q)
    g.strokeStyle = o.trousers || col; stroke(.098 * fat, 0, -.47, kx, ky); stroke(.07 * fat, kx, ky, ax, ay); g.strokeStyle = o.shoe || col; stroke(.048 * fat, ax, ay - .008, ax + .066 * cos(q * .7), ay - .008 - .066 * sin(q * .7))
  }
  g.save(); g.translate(0, -.45); g.rotate(lean); g.translate(0, .45); if (o.behind) o.behind(); arm(ph + PI + PI, o.armB); g.restore()
  leg(ph + PI, 1); leg(ph, 0)
  g.save(); g.translate(0, -.45); g.rotate(lean); g.translate(0, .45)
  shape(col, () => { g.moveTo(-.07 * fat, -.43); g.bezierCurveTo(-.1 * fat, -.58, -.105 * fat, -.74, -.062 * fat, -.81); g.quadraticCurveTo(0, -.85, .052 * fat, -.808); g.bezierCurveTo(.098 * fat, -.74, .085 * fat, -.58, .074 * fat, -.43); g.closePath() })
  if (o.coat) { const f = o.flap || 0; shape(o.coatcol || col, () => { g.moveTo(-.06, -.81); g.bezierCurveTo(-.11, -.7, -.1, -.5, -.13 - f * .5, o.coat); g.quadraticCurveTo(-.05 - f * .2, o.coat + .03, .02, o.coat + .012); g.quadraticCurveTo(.06, o.coat + .02, .1 - f * .1, o.coat - .012); g.bezierCurveTo(.085, -.55, .1, -.7, .052, -.81); g.closePath() }) }
  g.strokeStyle = o.skin || col; stroke(.05 * fat, 0, -.8, .014, -.86)
  shape(o.skin || col, () => { oval(.02, -.86 - .066 * head, .056 * head, .068 * head, .1); oval(.071 * head + .004, -.86 - .055 * head, .012 * head, .014 * head) })
  shape(o.hair || col, () => { g.moveTo(.066 * head, -.86 - .1 * head); g.bezierCurveTo(.05 * head, -.86 - .165 * head, -.06 * head, -.86 - .16 * head, -.056 * head, -.86 - .06 * head); g.quadraticCurveTo(-.05 * head, -.86 - .02 * head, -.03 * head, -.86 - .016 * head); g.quadraticCurveTo(-.02 * head, -.86 - .09 * head, .066 * head, -.86 - .1 * head) })
  if (o.on) o.on()
  const hand = arm(ph + PI, o.armF); if (o.hold) o.hold(hand)
  g.restore(); g.restore()
}
const css = c => typeof c === 'string' ? c : rgb(c)

// 每一个他。o = { ph, go, dir, now, a, col, acc }
const WHO = {
  clerk(x, y, h, o) {
    const c = css(o.col)
    rig(x, y, h, { ...o, col: c, lean: .05, coat: -.4, armF: o.phone ? [.55, 1.35] : null, armB: o.wave > .5 ? [2.2, .35 + .4 * sin(o.now * 5)] : null, on: () => { g.strokeStyle = css(o.acc || o.col); stroke(.018, .04, -.8, .062, -.62) }, hold: ([a, b]) => { if (o.phone) shape('rgba(250,252,250,.95)', () => g.rect(a + .005, b - .05, .018, .06)); else shape(c, () => { g.rect(a - .085, b + .01, .17, .125); g.rect(a - .03, b - .015, .06, .03) }) } })
  },
  singer(x, y, h, o) {
    const c = css(o.col), t = o.now, r = 1 - o.go, jump = abs(sin((songPhase ?? t * 9.2) / 2)) * .05 * r, hair = css(o.hair || o.col)
    rig(x, y - jump * h, h, {
      ...o, col: c, amp: .5, lean: -.1 * r + .02, legs: [[.34, .1], [-.3, .05]], coat: -.41, hair,
      armB: [.95, .75], armF: r > .5 ? [2.2 + .12 * sin(t * 9.2), .42] : [-.35, 1.75 + .28 * sin(t * 13)],
      behind: () => { g.strokeStyle = hair; for (let i = 0; i < 5; i++) stroke(.03, -.01, -.93, -.09 - .02 * i, -.93 + .03 * i + .02 * sin(t * 9 + i), -.13 - .012 * i, -.86 + .045 * i + .03 * sin(t * 9 + i)) },
      on: () => { g.save(); g.translate(.02, -.545); g.rotate(-.38); g.strokeStyle = o.neck || '#fbe9cf'; stroke(.026, .05, 0, .36, 0); stroke(.044, .36, 0, .405, 0); shape(css(o.acc), () => { oval(-.09, .005, .105, .098); oval(.035, 0, .075, .072) }); shape('rgba(30,8,20,.85)', () => oval(-.01, 0, .026, .026)); g.restore() }
    })
  },
  bird(x, y, h, o) { // 瑠璃の鳥。蓝的衣服，手伸出去
    const t = o.now, c = css(o.col), w = n => sin(t * 1.6 + n) * .02
    g.save(); g.translate(x, y); g.scale(o.dir * h, h); g.globalAlpha *= o.a ?? 1; g.lineCap = g.lineJoin = 'round'
    shape(css(o.hair || '#141822'), () => { g.moveTo(.05, -.985); g.bezierCurveTo(-.08, -1.03, -.1, -.93, -.095, -.86); g.bezierCurveTo(-.12, -.72, -.2 + w(0) * 2, -.6, -.26 + w(1) * 3, -.44 + w(2)); g.bezierCurveTo(-.18, -.5, -.13, -.5, -.1, -.42 + w(3)); g.bezierCurveTo(-.06, -.55, -.02, -.7, .0, -.82); g.closePath() })
    shape(c, () => { g.moveTo(-.055, -.815); g.quadraticCurveTo(0, -.845, .05, -.808); g.bezierCurveTo(.075, -.7, .05, -.6, .062, -.52); g.bezierCurveTo(.11, -.34, .17 + w(1), -.14, .24 + w(2), .012); g.quadraticCurveTo(-.2, .05, -.62 - .16 * o.go + w(3) * 3, .02); g.bezierCurveTo(-.42, -.05, -.3 + w(0), -.2, -.2, -.34); g.bezierCurveTo(-.14, -.43, -.085, -.5, -.07, -.56); g.bezierCurveTo(-.08, -.66, -.08, -.74, -.055, -.815) })
    g.strokeStyle = css(o.acc); g.lineWidth = .009; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-.02 + .012 * i, -.5); g.bezierCurveTo(-.06 + .03 * i, -.3, -.2 + .08 * i + w(i), -.12, -.38 + .13 * i + w(i) * 2, -.005); g.stroke() }
    g.strokeStyle = '#f3dccb'; stroke(.045, .0, -.8, .012, -.86); shape('#f6e3d4', () => { oval(.02, -.925, .056, .068, .1); oval(.073, -.915, .011, .013) })
    shape(css(o.hair || '#141822'), () => { g.moveTo(.076, -.955); g.bezierCurveTo(.06, -1.03, -.07, -1.03, -.07, -.9); g.bezierCurveTo(-.07, -.8, -.06, -.76, -.05, -.72); g.quadraticCurveTo(-.02, -.8, -.015, -.93); g.quadraticCurveTo(.03, -.965, .076, -.955) })
    shape(css(o.acc), () => { g.moveTo(.02, -.8); g.lineTo(.075, -.84); g.lineTo(.07, -.77); g.closePath(); g.moveTo(.02, -.8); g.quadraticCurveTo(.05, -.7, .035 + w(1), -.6); g.lineTo(.012, -.61); g.closePath() })
    const lift = .04 * sin(t * 1.1); g.strokeStyle = c; stroke(.058, .01, -.765, .15, -.7 - lift * .5, .3, -.745 - lift); g.strokeStyle = '#f6e3d4'; stroke(.03, .3, -.745 - lift, .355, -.765 - lift)
    g.restore(); feather(x + o.dir * h * .37, y - h * (.86 + lift + .03 * sin(t * 1.9)), 25 * S * (h / TALL), -.35 + .3 * sin(t * 1.4), css(o.acc), o.a ?? 1)
  },
  doze(x, y, h, o) { // 渡轮上睡着的人
    const t = o.now, c = css(o.col), b = .012 * sin(t * 1.25)
    g.save(); g.translate(x, y); g.scale(o.dir * h, h); g.globalAlpha *= o.a ?? 1; g.lineCap = g.lineJoin = 'round'
    g.strokeStyle = css(o.wood || '#8b4a2b'); stroke(.05, -.3, -.255, .2, -.255); stroke(.03, -.24, -.25, -.25, 0); stroke(.03, .14, -.25, .15, 0); stroke(.045, -.29, -.25, -.34, -.62)
    g.strokeStyle = c; stroke(.105, -.1, -.335, .16, -.33, ); stroke(.078, .16, -.33, .2, -.03); stroke(.05, .2, -.025, .275, -.02)
    shape(c, () => { g.moveTo(-.19, -.28); g.bezierCurveTo(-.27, -.5, -.25, -.63 + b, -.17, -.665 + b); g.bezierCurveTo(-.09, -.69 + b, -.02, -.6 + b, .0, -.5); g.bezierCurveTo(.02, -.4, .03, -.34, .02, -.28); g.closePath() })
    shape(css(o.acc), () => { g.moveTo(-.12, -.42); g.quadraticCurveTo(.05, -.47 + b, .2, -.385); g.quadraticCurveTo(.25, -.25, .23, -.16); g.quadraticCurveTo(.05, -.21, -.13, -.24); g.closePath() })
    g.strokeStyle = c; stroke(.055, -.13, -.61 + b, -.08, -.45, .06, -.43)
    g.save(); g.translate(-.11, -.68 + b); g.rotate(.42 + b * 4); shape(css(o.skin || o.col), () => { oval(.02, -.07, .058, .069, .1); oval(.076, -.06, .012, .014) }); g.strokeStyle = css(o.skin || o.col); stroke(.05, 0, .02, .014, -.03)
    shape(css(o.hat || '#e8503a'), () => { g.moveTo(-.06, -.1); g.quadraticCurveTo(-.05, -.185, .03, -.18); g.quadraticCurveTo(.09, -.17, .088, -.098); g.lineTo(.135, -.082); g.lineTo(.13, -.07); g.lineTo(-.06, -.085) }); g.restore(); g.restore()
  },
  captain(x, y, h, o) {
    const c = css(o.col), t = o.now, r = 1 - o.go
    rig(x, y, h, {
      ...o, col: c, coatcol: css(o.coat || o.col), coat: -.15, flap: .14 + .07 * sin(t * 3.1) + .03 * sin(t * 7.3), legs: [[.2, .02], [-.2, .02]], armF: r > .5 ? [1.62, .35] : null,
      on: () => { shape(css(o.acc), () => { g.rect(.045, -.7, .022, .022); g.rect(.048, -.62, .022, .022); g.rect(.05, -.54, .022, .022) }); shape('#fff6e2', () => { g.moveTo(-.075, -.975); g.quadraticCurveTo(-.1, -1.045, 0, -1.04); g.quadraticCurveTo(.1, -1.045, .09, -.97); g.closePath() }); shape(css(o.brim || INK), () => { g.moveTo(-.06, -.985); g.lineTo(.085, -.98); g.quadraticCurveTo(.135, -.965, .13, -.945); g.lineTo(-.055, -.955); g.closePath() }) },
      hold: ([a, b]) => { if (r > .5) { g.strokeStyle = css(o.acc); stroke(.034, .085, -.925, a + .06, b - .02); stroke(.05, a + .03, b - .015, a + .09, b - .03) } }
    })
  },
  pair(x, y, h, o) { // 旁边那个人有时候在，有时候不在
    const c = css(o.col), t = o.now, b = o.both ?? 1, gap = .37 * h * o.dir
    if (b > .01) rig(x - gap - (o.lag || 0) * o.dir, y, h * .93, {
      ...o, a: (o.a ?? 1) * b, ph: o.ph + .5, col: css(o.other || o.col), coat: -.3, flap: .02, legs: [[-.26, .12], [.3, .06]], hair: css(o.hair2 || o.other || o.col), armF: [.55, .1], lean: .03 * (1 - o.go),
      behind: () => { g.strokeStyle = css(o.acc2 || CREAM); g.lineWidth = .045; g.beginPath(); g.moveTo(-.02, -.82); g.bezierCurveTo(-.14, -.84 + .02 * sin(t * 3), -.2, -.72 + .03 * sin(t * 3 + 1), -.33, -.76 + .04 * sin(t * 3 + 2)); g.stroke() },
      on: () => { g.strokeStyle = css(o.acc2 || CREAM); stroke(.05, -.04, -.825, .045, -.815); shape(css(o.hair2 || o.other || o.col), () => oval(-.03, -.9, .045, .075)) }
    })
    rig(x, y, h, {
      ...o, col: c, coat: -.36, legs: [[.3, .06], [-.28, .12]], armB: b > .5 ? [-.52, .05] : null, armF: [.5, 1.95], lean: -.03 * (1 - o.go) * b,
      hold: ([a, q]) => {
        g.strokeStyle = css(INK); stroke(.014, a, q + .04, a - .05, -1.27)
        g.save(); g.translate(a - .13, -1.17); g.rotate(-.07 + .02 * sin(t * 1.7)); const w = .5
        shape(css(o.acc), () => { g.moveTo(-w, .06); g.bezierCurveTo(-w * .8, -.2, w * .8, -.2, w, .06); for (let i = 5; i > 0; i--) g.quadraticCurveTo(-w + (i - .5) * w * .4, .0, -w + (i - 1) * w * .4, .06) })
        shape('rgba(255,243,220,.32)', () => { g.moveTo(-w * .2, .06); g.quadraticCurveTo(-w * .16, -.1, 0, -.128); g.quadraticCurveTo(w * .16, -.1, w * .2, .06); g.quadraticCurveTo(0, .0, -w * .2, .06) }); g.restore()
      }
    })
  },
  moon(x, y, h, o) {
    const t = o.now, hop = o.hop ?? 1, up = (o.go * abs(sin(o.ph * .21)) * .5 + (1 - o.go) * (.07 + .04 * sin(t * 1.3))) * hop, c = css(o.col)
    rig(x, y - up * h, h, {
      ...o, ph: o.ph * .42, col: c, fat: 1.55, amp: .5, lean: .06 * sin(t * .8), armF: [.5 + .5 * o.go * sin(o.ph * .21) + .12 * sin(t), .5], armB: [-.55 - .2 * sin(t * .9), .4], legs: [[.18, .3], [-.12, .35]],
      behind: () => shape(css(o.pack || o.acc), () => g.roundRect(-.2, -.83, .15, .32, .04)),
      on: () => { shape(c, () => oval(.02, -.935, .118, .118)); shape(css(o.visor || GOLD), () => oval(.055, -.935, .076, .07)); shape('rgba(255,255,255,.75)', () => oval(.075, -.965, .02, .013, -.6)); shape(css(o.acc), () => { g.rect(-.03, -.71, .085, .03); g.rect(-.11, -.47, .22, .022) }) }
    })
  },
  child(x, y, h, o) {
    const t = o.now, c = css(o.col), r = 1 - o.go, j = abs(sin(t * 5)) * .05 * r
    rig(x, y - j * h, h * .64, {
      ...o, ph: o.ph * 1.5, col: c, amp: .72, head: 1.62, lean: .12 * o.go, fat: 1.12, armF: o.kite ? [2.35 + .1 * sin(t * 3), .2] : null, bend: .9,
      behind: () => { shape(css(o.acc), () => g.roundRect(-.235, -.8, .19, .28, .05)); shape('rgba(255,243,220,.85)', () => g.rect(-.215, -.66, .15, .03)) }
    })
    if (o.dog !== 0) dog(x - o.dir * h * .62, y, h * .36, { ...o, col: o.dogcol || o.col })
  },
}
function feather(x, y, s, r, c, a = 1) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.globalAlpha *= a; shape(c, () => { g.moveTo(-1.1, .1); g.bezierCurveTo(-.5, -.42, .5, -.4, 1.05, -.06); g.bezierCurveTo(.5, .3, -.3, .34, -.8, .16) }); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineCap = 'round'; g.lineWidth = .05; g.beginPath(); g.moveTo(-1.35, .16); g.quadraticCurveTo(-.2, -.02, .85, -.05); g.stroke(); g.restore()
}
function fly(x, y, s, f, dir, c, a = 1, belly = 'rgba(255,255,255,.7)') { // 鸟，翅膀一扇
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.globalAlpha *= a; const col = css(c), k = f * .95
  const wing = (bx, r) => shape(col, () => { g.moveTo(bx + .2, -.1); g.bezierCurveTo(bx + .16, -.45 * k - .12, bx - .1 + r, -.95 * k, bx - .5 + r, -1.25 * k); g.bezierCurveTo(bx - .5 + r * .6, -.8 * k, bx - .42, -.4 * k, bx - .34, -.02); g.closePath() })
  g.save(); g.globalAlpha *= .7; wing(.18, .34); g.restore()
  shape(col, () => { g.moveTo(.86, -.13); g.lineTo(.66, -.2); g.bezierCurveTo(.56, -.34, .38, -.32, .28, -.2); g.bezierCurveTo(.0, -.2, -.3, -.12, -.55, .0); g.lineTo(-1.12, -.1); g.lineTo(-.88, .06); g.lineTo(-1.1, .2); g.lineTo(-.5, .13); g.bezierCurveTo(-.1, .24, .4, .2, .6, -.04); g.closePath() })
  shape(belly, () => { g.moveTo(.56, -.02); g.bezierCurveTo(.36, .16, .02, .2, -.3, .13); g.bezierCurveTo(.0, .1, .3, .06, .56, -.02) }); shape('#fff', () => oval(.55, -.2, .035, .035)); wing(.08, 0); g.restore()
}
function ferry(x, y, a, t) {
  g.save(); g.globalAlpha *= a; g.translate(x, y + 2 * sin(t * 1.1) * S); g.rotate(.008 * sin(t * .9)); g.scale(face() * S, S)
  g.strokeStyle = '#3a5a70'; g.lineCap = 'round'; for (const k of [-150, -60, 60, 140]) stroke(4, k, -26, k, -168); shape('#fff6e6', () => g.roundRect(-178, -180, 346, 15, 7)); shape('#ff7a3c', () => g.rect(-172, -168, 334, 5))
  shape('#fff6e6', () => { g.moveTo(-205, -30); g.lineTo(232, -30); g.quadraticCurveTo(206, 12, 170, 32); g.lineTo(-176, 32); g.quadraticCurveTo(-202, 10, -205, -30) }); shape('#ff7a3c', () => { g.moveTo(-203, -12); g.lineTo(222, -12); g.lineTo(216, -2); g.lineTo(-201, -2) }); shape('#2d5f85', () => { g.moveTo(-190, 18); g.lineTo(190, 18); g.lineTo(168, 33); g.lineTo(-177, 33) })
  g.strokeStyle = '#fff6e6'; stroke(3.4, -195, -58, 40, -58); for (let k = -195; k < 60; k += 47) stroke(3, k, -58, k, -30); for (let k = 0; k < 2; k++) { g.strokeStyle = '#e8503a'; g.lineWidth = 6; g.beginPath(); g.arc(104, -72, 13, 0, TAU); g.stroke() }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-216 - 34 * i, 30 + 5 * i); g.quadraticCurveTo(-250 - 34 * i, 24 + 5 * i + 3 * sin(t * 3 + i), -276 - 40 * i, 32 + 6 * i); g.stroke() } g.beginPath(); g.moveTo(180, 33); g.quadraticCurveTo(214, 20, 240, 36); g.stroke(); g.restore()
}
function dog(x, y, h, o) {
  const t = o.now, p = o.ph * 2.1; g.save(); g.translate(x, y - abs(sin(p)) * .08 * h * o.go); g.scale(o.dir * h, h); g.globalAlpha *= o.a ?? 1; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = css(o.col)
  for (const [i, lx] of [-.36, -.28, .26, .34].entries()) { const s = .6 * sin(p + (i > 1 ? 2.2 : 0) + (i % 2) * .7) * o.go; stroke(.1, lx, -.42, lx + .18 * sin(s), -.2, lx + .34 * sin(s * 1.2), -.02) }
  shape(css(o.col), () => { g.moveTo(-.46, -.5); g.bezierCurveTo(-.4, -.72, .2, -.7, .42, -.74); g.bezierCurveTo(.5, -.5, .4, -.34, .2, -.36); g.bezierCurveTo(-.1, -.4, -.3, -.3, -.42, -.36); g.closePath(); oval(.52, -.86, .16, .13, -.1); oval(.67, -.83, .1, .065, .1) })
  stroke(.13, .34, -.62, .48, -.82); shape(css(o.col), () => { g.moveTo(.42, -.92); g.lineTo(.36, -1.12); g.lineTo(.54, -.98) }); g.lineWidth = .075; g.beginPath(); g.moveTo(-.44, -.55); const w = sin(t * 14) * .16; g.quadraticCurveTo(-.62, -.62, -.66 + w * .4, -.9 + abs(w) * .3); g.stroke()
  g.strokeStyle = css(CORAL); stroke(.05, .36, -.72, .47, -.66); g.restore()
}
function whale(x, y, s, r, dir, c, belly, a = 1) {
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.rotate(r); g.globalAlpha *= a; const col = css(c)
  shape(col, () => { g.moveTo(.18, .06); g.quadraticCurveTo(.1, .22, -.06, .29); g.quadraticCurveTo(-.03, .15, .06, .05) })
  shape(col, () => { g.moveTo(.5, .012); g.bezierCurveTo(.44, -.09, .24, -.135, .03, -.125); g.quadraticCurveTo(-.08, -.122, -.13, -.13); g.quadraticCurveTo(-.15, -.1, -.19, -.088); g.bezierCurveTo(-.3, -.06, -.38, -.05, -.44, -.075); g.bezierCurveTo(-.47, -.15, -.53, -.19, -.6, -.2); g.bezierCurveTo(-.585, -.13, -.55, -.08, -.5, -.05); g.bezierCurveTo(-.56, -.04, -.61, .0, -.63, .06); g.bezierCurveTo(-.56, .05, -.49, .02, -.45, -.02); g.bezierCurveTo(-.32, .03, -.15, .1, .08, .118); g.bezierCurveTo(.3, .13, .46, .1, .5, .012) })
  shape(css(belly), () => { g.moveTo(.5, .016); g.bezierCurveTo(.4, .03, .2, .05, -.05, .085); g.bezierCurveTo(.05, .118, .2, .124, .3, .116); g.bezierCurveTo(.42, .1, .48, .07, .5, .016) })
  g.strokeStyle = col; g.lineWidth = .006; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(.46 - .03 * i, .036 + .018 * i); g.quadraticCurveTo(.25, .07 + .014 * i, .04 + .03 * i, .092 + .007 * i); g.stroke() }
  shape(css(belly), () => oval(.33, .0, .009, .007)); g.restore()
}

// ---- 路上的东西
const seen = (step, a, b, f, pad = 90) => { const v = W / 2 + pad * S; for (let i = floor(max(a, mid - v) / step), n = min(b, mid + v) / step; i <= n; i++) f(i, i * step) }
const lamp = (x, y, r, c, a) => { const q = glow.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(c, a)); q.addColorStop(.3, rgb(c, a * .38)); q.addColorStop(1, rgb(c, 0)); glow.fillStyle = q; glow.fillRect(x - r, y - r, r * 2, r * 2) }
const say = zh ? '收到' : 'Noted.'
const DRAW = [
  // 上班的人
  (p, u, t, l) => {
    const y = HY(), end = LIFE[1].from + W
    for (const [z, col, up] of [[31, '#b9bbba', 1.15], [0, '#a2a5a5', .8]]) seen(58 * S, -W, end, (i, k) => {
      const w = (34 + 30 * hash(i + z)) * S, h = (40 + 150 * Math.pow(hash(i + z + 5), 1.6)) * S * up * ss(0, .8, p), x = X(k) - w / 2; if (hash(i + z + 9) < .12) return
      g.globalAlpha = p; shape(col, () => g.rect(x, y - h, w, h + 1))
      if (z) return
      shape('rgba(250,251,246,.8)', () => { const cx = floor(w / (8 * S)), gx = (w - cx * 8 * S) / 2; for (let a = 0; a < cx; a++) for (let b = 1; b * 11 * S < h - 4; b++) if (hash(i * 31 + a * 7.3 + b * 3.1) > .5) g.rect(x + gx + (a * 8 + 1.6) * S, y - h + b * 11 * S - 5 * S, 4.6 * S, 5.5 * S) })
    })
    for (const [row, dy, sc, col] of [[1, -5, .93, '#858989'], [2, 9, 1.08, '#4d5152']]) for (let j = -11; j <= 11; j++) {
      const k = man.k + (j + .5 * (row - 1) + .28) * TALL * .74 + (hash(j + row * 40) - .5) * 26 * S, x = X(k); if (x < -80 || x > W + 80) continue
      if (row === 2 && abs(k - man.k) < TALL * .55) continue
      l.push([row === 1 ? 0 : 2, () => { g.globalAlpha = p; WHO.clerk(x, ground(k) + dy * S, TALL * sc * (.95 + .1 * hash(j + row * 7)), { ph: phase(), go: 1 - man.stop, dir: face(), now: t, col, phone: hash(j * 3 + row) > .45 }) }])
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${13 * S}px Book,serif`
    for (let j = 0; j < 19; j++) { // 十九个
      const a = (t * .085 + hash(j + 70)) % 1, x = X(man.k + ((j + .5) / 19 - .5) * min(W * 1.1, 1500 * S)) + 5 * sin(t + j), yy = ground(man.k) - TALL * (1.1 + .42 * a), w = (zh ? 21 : 26) * S, al = sin(PI * a) * p * .95
      g.globalAlpha = al; shape('#fbfcf8', () => { g.roundRect(x - w, yy - 12 * S, w * 2, 24 * S, 6 * S); g.moveTo(x - 4 * S, yy + 11 * S); g.lineTo(x + 1 * S, yy + 18 * S); g.lineTo(x + 6 * S, yy + 11 * S) }); g.fillStyle = '#5b5f60'; g.fillText(say, x, yy + 1)
    }
  },
  // 对岸全是来听的人
  (p, u, t, l) => {
    const pulse = songPhase == null ? sin(t * 9.2) : cos(songPhase)
    const y = HY() + 3 * S, up = pop(u) * p, a = LIFE[1].from - W * .3, b = LIFE[2].from + W * .8, beat = Math.pow(.5 + .5 * pulse, 3)
    g.globalAlpha = p
    for (const [z, sc, dy, col] of [[0, .8, -11, '#5e1540'], [50, 1, 0, '#2b0726']]) shape(col, () => seen(12.5 * S * sc, a, b, (i, k) => { const r = (5.2 + 1.8 * hash(i + z)) * S * sc, x = X(k + 4 * hash(i + 2)), h = (14 + 9 * hash(i + z + 4) + 3 * abs(sin(t * 4.6 + hash(i) * 2))) * S * up; g.moveTo(x + r, y + dy * S * up - h); g.arc(x, y + dy * S * up - h, r, 0, TAU); g.rect(x - r * 1.25, y + dy * S * up - h + r * .7, r * 2.5, h) }))
    const sway = sin(t * 2.3) * .55, hue = [GOLD, CREAM, hex('#4fe3d2'), hex('#ff6fae')]
    seen(13 * S, a, b, (i, k) => { if (hash(i + 81) < .22) return; const x = X(k), h = (30 + 18 * hash(i + 6)) * S * up, y0 = y - h, an = sway + (hash(i + 9) - .5) * .35, c = hue[floor(hash(i + 17) * 4)], n = 15 * S, x1 = x + n * sin(an), y1 = y0 - n * cos(an); g.strokeStyle = rgb(mix(c, CREAM, .35)); stroke(2.5 * S, x, y0, x1, y1); glow.strokeStyle = rgb(c, .55 * p); glow.lineWidth = 7 * S; glow.lineCap = 'round'; glow.beginPath(); glow.moveTo(x, y0); glow.lineTo(x1, y1); glow.stroke() })
    const beam = (x, y0, x1, y1, w, c, al) => { const q = glow.createLinearGradient(x, y0, x1, y1); q.addColorStop(0, rgb(c, al)); q.addColorStop(1, rgb(c, al * .12)); glow.fillStyle = q; const n = Math.hypot(x1 - x, y1 - y0), nx = (y1 - y0) / n * w, ny = -(x1 - x) / n * w; glow.beginPath(); glow.moveTo(x - 3, y0); glow.lineTo(x + 3, y0); glow.lineTo(x1 + nx, y1 + ny); glow.lineTo(x1 - nx, y1 - ny); glow.fill() }
    const m = X(man.k), gy = ground(man.k), cs = [CORAL, hex('#ff4f9a'), GOLD, VIOLET]
    for (let i = 0; i < 6; i++) beam(W * (i + .5) / 6, HY() - 6 * S, W * (i + .5) / 6 + sin(t * .9 + i * 1.7) * 260 * S, -40, 62 * S, cs[i % 4], (.34 + .2 * beat) * p)
    beam(m - WAY * 190 * S, -30, m, gy, 74 * S, CREAM, .5 * p); lamp(m, gy - TALL * .5, 170 * S, hex('#ffd9a0'), .34 * p)
    seen(46 * S, a, b, (i, k) => { const x = X(k), yy = ground(k) + 5 * S; g.globalAlpha = p; shape('#ffe7b8', () => oval(x, yy, 5 * S, 2.6 * S)); lamp(x, yy, 30 * S, GOLD, (.4 + .3 * beat) * p) })
    l.push([3, () => bits(90, t, p, 60, i => [CORAL, GOLD, TEAL, PINK, CREAM, VIOLET][i % 6], (s, r) => g.rect(-4 * s, -2.4 * s * abs(cos(r)), 8 * s, 4.8 * s * abs(cos(r)) + .6))])
  },
  // 放走过一只鸟
  (p, u, t, l) => {
    const me = LIFE[AT.bird], y = HY(), up = pop(u) * p, a = me.from - W * .1, b = LIFE[AT.bird + 1].from + W * .4
    g.globalAlpha = p; g.strokeStyle = '#8a97b8'; g.lineCap = 'round'
    for (const [n, w] of [[0, 2], [1, 1.6]]) { g.lineWidth = w * S; g.beginPath(); for (let x = -9; x <= W + 9; x += 30) { const k = mid + WAY * (x - W / 2), z = ((k / (760 * S)) % 1 + 1) % 1; g.lineTo(x, H * (.40 + .035 * n) + 46 * S * 4 * z * (z - 1) * -1 * .55) } g.stroke() } // 电线
    const cage = (k, r) => { // 笼子，门开着
      const x = X(k), y0 = ground(k) + 2 * S; g.save(); g.translate(x, y0); g.scale(WAY * r * S * up, r * S * up); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = p; g.strokeStyle = '#2a52b8'
      shape('rgba(233,240,255,.75)', () => { g.moveTo(-.52, 0); g.lineTo(-.52, -.8); g.bezierCurveTo(-.52, -1.42, .52, -1.42, .52, -.8); g.lineTo(.52, 0) })
      g.lineWidth = .028; for (let i = -3; i <= 3; i++) { if (i === -2 || i === -1) { stroke(.026, i * .165, -.8, i * .165, -.72); stroke(.026, i * .165, -.2, i * .165, -.04) } else stroke(.026, i * .165, -.04, i * .165, -.8); g.beginPath(); g.moveTo(i * .165, -.8); g.quadraticCurveTo(i * .15, -1.2, 0, -1.27); g.stroke() }
      for (const h of [-.8, -.04]) stroke(.045, -.52, h, .52, h); stroke(.04, -.52, 0, -.52, -.8); stroke(.04, .52, 0, .52, -.8); stroke(.06, -.58, .02, .58, .02); g.lineWidth = .035; g.beginPath(); g.arc(0, -1.35, .07, 0, TAU); g.stroke(); stroke(.03, .02, -.46, .4, -.46)
      stroke(.034, -.42, -.72, -.42, -.2); stroke(.034, -.08, -.72, -.08, -.2); stroke(.034, -.42, -.72, -.08, -.72); stroke(.034, -.42, -.2, -.08, -.2) // 门框
      stroke(.034, -.42, -.72, -.86, -.8, -.86, -.26, -.42, -.2); stroke(.024, -.56, -.74, -.56, -.22); stroke(.024, -.7, -.77, -.7, -.24); g.restore() }
    cage(me.at + max(W * .33, 262 * S), 150)
    g.globalAlpha = p; for (const [z, c, hh, y1] of [[0, '#5e82d6', 34, 8], [30, '#3b63c4', 34, 34], [60, '#2246a3', 24, 60]]) shape(c, () => { g.moveTo(-9, H + 9); for (let x = -9; x <= W + 9; x += 9) { const k = mid + WAY * (x - W / 2), q = ss(a, a + 300 * S, k) * (1 - ss(b - 420 * S, b, k)); g.lineTo(x, H * .742 + y1 * S - (hh * noise(k / (150 * S) + z) + 9 * sin(k / 41 / S + z + t * .5)) * S * q * up + (1 - q * up) * H * .3) } g.lineTo(W + 9, H + 9) }) // 蓝的布，一直铺到脚下
    l.push([3, () => {
      for (let i = 0; i < 24; i++) { const v = (hash(i + 40) + t * (.035 + .03 * hash(i))) % 1, x = ((hash(i) * (W + 200) - WAY * mid * .5 + 60 * sin(t * .6 + i)) % (W + 200) + W + 200) % (W + 200) - 100; g.globalAlpha = p * (1 - ss(.68, .86, v)); feather(x, v * H * .9 - 20, (9 + 13 * hash(i + 3)) * S, .8 * sin(t * .9 + i * 2), ['#2a52b8', '#5b82e0', '#a9bdf0'][i % 3]) }
      const q = (t * .11) % 1, x0 = X(man.k) + WAY * TALL * .4 // 那一只
      g.globalAlpha = p; fly(x0 + WAY * (40 + 430 * q) * S * (W > 760 ? 1 : .42), ground(man.k) - TALL * 1.06 - (250 * Math.pow(q, .8) + 16 * sin(t * 2)) * S, 54 * S, .25 + .75 * sin(t * 8), WAY, LAPIS, ss(0, .06, q) * (1 - ss(.86, 1, q)))
      for (let i = 0; i < 9; i++) { const z = (t * .02 + hash(i + 7)) % 1; g.globalAlpha = p * sin(PI * z); fly(W * (.5 + WAY * (z * 1.2 - .6)), H * (.16 + .30 * hash(i + 2) - .06 * z), (13 + 9 * hash(i)) * S, .2 + .8 * sin(t * 8 + i * 2), WAY, '#6d8bd6') }
    }])
  },
  // 堤是船
  (p, u, t, l) => {
    const me = LIFE[AT.captain], y = HY(), up = pop(u) * p, tk = me.at
    for (let i = 0; i < 3; i++) { g.globalAlpha = p * (.5 + .16 * i); shape(['#5fa8a4', '#2f8791', '#12697c'][i], () => { const y0 = y + (12 + 30 * i) * S; g.moveTo(-9, H * .76); for (let x = -9; x <= W + 9; x += 9) { const k = mid + WAY * (x - W / 2); g.lineTo(x, y0 - (3 + 3 * i) * S * abs(sin(k / (54 + 14 * i) / S + t * (.8 + .2 * i) + i)) * 1.5) } g.lineTo(W + 9, H * .76) }) }
    // 鲸
    const T = 4.9, q = (t % T) / 3.7, wx = tk + max(W * .33, 210 * S), sz = min(330 * S, W * .72)
    if (q < 1.25) {
      const k = wx + (q - .5) * 330 * S, yy = y + 74 * S - sin(clamp(q) * PI) * 235 * S, v = Math.atan2(-cos(clamp(q) * PI) * 235 * PI, 330)
      g.save(); g.beginPath(); g.rect(-9, -9, W + 18, y + 34 * S); g.clip(); g.globalAlpha = p; if (q < 1) whale(X(k), yy, sz, v * .72, WAY, '#083a4c', '#e6f2e4'); g.restore()
      for (const [q0, kk] of [[.1, wx - 120 * S], [.86, wx + 118 * S]]) { const s = (q - q0) / .36; if (s < 0 || s > 1) continue; g.globalAlpha = p * (1 - s); shape('#f4fbf3', () => { for (let i = 0; i < 34; i++) { const an = (hash(i + 5) - .5) * 1.9, sp = (90 + 170 * hash(i + 8)) * S, r = (1.5 + 3.4 * hash(i)) * S; oval(X(kk) + sin(an) * sp * s, y + 30 * S - cos(an) * sp * s + 170 * S * s * s, r, r) } }) }
    }
    g.globalAlpha = p; g.lineCap = 'round'; g.strokeStyle = '#fdf6e4'
    for (let i = 0; i < 9; i++) { const k = tk - W * .5 + hash(i + 3) * W * 1.1 + t * (9 + 9 * hash(i)) % 200, x = X(k), yy = H * (.47 + .09 * hash(i + 12)) + 7 * sin(t + i), s = (7 + 7 * hash(i + 1)) * S, f = sin(t * 5.5 + i * 2) * .55; g.lineWidth = 2 * S; g.beginPath(); g.moveTo(x - s, yy - s * f); g.quadraticCurveTo(x - s * .4, yy - s * .35, x, yy); g.quadraticCurveTo(x + s * .4, yy - s * .35, x + s, yy - s * f); g.stroke() }
    // 帆、缆、栏杆
    const mast = (k, s) => {
      const x = X(k), b = ground(k), h = H * .56 * s * up, bl = 1 + .06 * sin(t * 1.3 + k), w = 118 * S * s
      g.save(); g.translate(x, b); g.rotate(tilt * WAY * 1.4); g.scale(WAY, 1); g.globalAlpha = p; g.strokeStyle = '#2b1a14'; stroke(8 * S, 0, 0, 0, -h * 1.06)
      for (const [a, c, sc] of [[.2, .58, 1], [.6, .98, .74]]) {
        const y0 = -h * a, y1 = -h * c, ww = w * sc; shape('#fff1d2', () => { g.moveTo(-ww * .72, y1); g.lineTo(ww * .8, y1); g.quadraticCurveTo(ww * 1.35 * bl, (y0 + y1) / 2, ww * .9, y0); g.quadraticCurveTo(0, y0 - 16 * S, -ww * .82, y0); g.quadraticCurveTo(-ww * .3, (y0 + y1) / 2, -ww * .72, y1) })
        g.save(); g.clip(); shape('#ff6a45', () => { for (const n of [-.55, .05, .65]) { g.moveTo(ww * n, y1); g.lineTo(ww * (n + .3), y1); g.quadraticCurveTo(ww * (n + .3) + ww * .35 * bl, (y0 + y1) / 2, ww * (n + .32), y0); g.lineTo(ww * n, y0); g.quadraticCurveTo(ww * n + ww * .3 * bl, (y0 + y1) / 2, ww * n, y1) } }); g.restore()
        g.strokeStyle = '#2b1a14'; stroke(5 * S, -ww * .84, y1, ww * .9, y1)
      }
      shape('#ff6a45', () => { g.moveTo(0, -h * 1.06); g.quadraticCurveTo(24 * S, -h * 1.09 + 4 * sin(t * 6), 52 * S, -h * 1.045 + 5 * sin(t * 6 + 1)); g.lineTo(0, -h * 1.02) })
      g.strokeStyle = 'rgba(43,26,20,.75)'; stroke(1.5 * S, 0, -h, 210 * S, 0); stroke(1.5 * S, 0, -h, -190 * S, 0); g.restore()
    }
    mast(tk - max(W * .33, 305 * S), 1); mast(tk + max(W * .66, 430 * S), .92)
    const a = me.from + W * .02, b = LIFE[AT.captain + 1].from + W * .1
    g.strokeStyle = '#2b1a14'; g.globalAlpha = p; seen(44 * S, a, b, (i, k) => stroke(4 * S, X(k), ground(k), X(k), ground(k) - 30 * S * up))
    g.lineWidth = 4 * S; g.beginPath(); let on = 0; seen(22 * S, a, b, (i, k) => { g[on++ ? 'lineTo' : 'moveTo'](X(k), ground(k) - 31 * S * up) }); g.stroke()
    l.push([3, () => { for (let i = 0; i < 3; i++) { g.globalAlpha = p; const y0 = H * (.832 + .052 * i) + 5 * sin(t * .9 + i) * S; const path = () => { for (let x = -9; x <= W + 9; x += 8) { const k = mid * (1 + .12 * i) + WAY * (x - W / 2); g.lineTo(x, y0 - (15 + 5 * i) * S * Math.pow(abs(sin(k / (92 + 20 * i) / S + t * (.55 + .12 * i) + i * 2)), .8)) } }; shape(['#0d6479', '#0a5067', '#083f55'][i], () => { g.moveTo(-9, H + 9); path(); g.lineTo(W + 9, H + 9) }); g.strokeStyle = 'rgba(255,244,214,.72)'; g.lineWidth = 2.6 * S; g.beginPath(); path(); g.stroke() } }])
  },
  // 两个人在走
  (p, u, t, l) => {
    const me = LIFE[AT.pair], y = HY(), up = pop(u) * p, a = me.from - W * .2, b = LIFE[AT.moon].from + W * .6, pk = ['#f3a5bf', '#fbc4d0', '#ffe3e2', '#e985a9']
    for (const z of [0, 1]) seen(21 * S, a, b, (i, k) => { const r = (9 + 13 * hash(i + z * 60)) * S * up; g.globalAlpha = p * .92; shape(pk[floor(hash(i + 7 + z) * 3) + (z ? 0 : 1)], () => oval(X(k + 9 * hash(i)), y - (3 + 15 * hash(i + 4) * (1 - z)) * S, r, r * .72)) })
    const tree = (k, s, seed) => {
      const x = X(k), b0 = ground(k) + 3, sw = sin(t * .7 + seed) * 4 * S; g.globalAlpha = p; g.strokeStyle = '#4c2036'; g.lineCap = 'round'; const q = s * up * S, P = (a, b) => [x + a * q * WAY + sw * b / 330, b0 - b * q]
      const limb = (w, ...n) => { g.lineWidth = w * q; g.beginPath(); g.moveTo(...P(n[0], n[1])); g.bezierCurveTo(...P(n[2], n[3]), ...P(n[4], n[5]), ...P(n[6], n[7])); g.stroke() }
      limb(20, 0, 0, 4, 70, -14, 130, 6, 200); limb(12, 0, 130, 20, 190, 60, 230, 84, 290); limb(11, 0, 150, -26, 200, -56, 240, -84, 286); limb(9, 4, 190, 0, 250, 24, 300, 10, 360)
      for (let i = 0; i < 96; i++) { const an = hash(i + seed) * TAU, rr = Math.sqrt(hash(i + seed + 30)), [cx, cy] = P(cos(an) * rr * 200 + 10, 318 + sin(an) * rr * 96 + 18 * cos(an * 2)), r = (17 + 25 * hash(i + seed + 60)) * q; shape(pk[(i * 7 + (i > 52 ? 2 : 0)) % 4], () => { oval(cx, cy, r, r * .8); oval(cx + r * .7, cy + r * .3, r * .55, r * .5) }) }
    }
    tree(me.at - max(W * .345, 330 * S), 1, 3); tree(me.at + max(W * .37, 345 * S), 1.12, 19); tree(me.at + max(W * .37, 345 * S) + 560 * S, .9, 41)
    g.globalAlpha = p; shape('#f7b3c6', () => seen(7 * S, me.from, b, (i, k) => { if (hash(i + 2) > .45) oval(X(k), ground(k) + (3 + 17 * hash(i) ** 2) * S, 3.4 * S, 1.6 * S) }))
    l.push([3, () => bits(110, t * .55, p, 90, i => pk[i % 4], (s, r) => { g.moveTo(-5 * s, 0); g.quadraticCurveTo(0, -5.4 * s * abs(cos(r)) - .5, 5 * s, 0); g.quadraticCurveTo(0, 2.6 * s, -5 * s, 0) })])
  },
  // 月亮上
  (p, u, t, l) => {
    const me = LIFE[AT.moon], up = pop(u), r = 158 * S, k = me.at + max(W * .315, r + 128 * S), x = X(k), y = HY() - 92 * S + (1 - up) * 300 * S
    for (let i = 0; i < 170; i++) { const xx = ((hash(i + 1) * W * 1.3 + WAY * -mid * .12) % W + W) % W, yy = H * .6 * hash(i + 400), q = (.55 + .45 * sin(t * (1 + hash(i) * 2) + i * 3)) * p, s = (1 + 2.1 * hash(i + 90) ** 4) * S; g.globalAlpha = q; shape('#fdf7e6', () => oval(xx, yy, s, s)); if (hash(i + 90) > .82) lamp(xx, yy, 13 * S, hex('#cfd4ff'), .5 * q) }
    const f = (t % 5.5) / .9; if (f < 1) { const x0 = W * (.5 - WAY * .1), a = glow.createLinearGradient(x0 + WAY * f * 340, H * .08 + f * 120, x0 + WAY * (f * 340 - 130), H * .08 + f * 120 - 46); a.addColorStop(0, rgb(CREAM, p * (1 - f))); a.addColorStop(1, rgb(CREAM, 0)); glow.strokeStyle = a; glow.lineWidth = 3; glow.beginPath(); glow.moveTo(x0 + WAY * f * 340, H * .08 + f * 120); glow.lineTo(x0 + WAY * (f * 340 - 130), H * .08 + f * 120 - 46); glow.stroke() }
    g.save(); g.beginPath(); g.rect(0, 0, W, ground(man.k) + 4); g.clip(); g.globalAlpha = p; lamp(x, y, r * 1.9, hex('#5f8dff'), .5 * p)
    g.save(); shape('#2b86d9', () => oval(x, y, r, r)); g.clip()
    const land = (c, n, sd, sy) => shape(c, () => { for (let i = 0; i < n; i++) { const a = (hash(i + sd) * 2.8 + t * .012 + i * .37) % 2.8 - 1.4; oval(x + a * r, y + (hash(i + sd + 9) * 2 - 1) * r * .9, r * (.1 + .22 * hash(i + sd + 3)), r * (.05 + sy * hash(i + sd + 5)), -.3 + .5 * hash(i)) } })
    land('#3fb487', 11, 5, .17); land('#e8c56a', 4, 60, .08); land('rgba(255,255,255,.88)', 15, 90, .035)
    shape('rgba(8,8,60,.42)', () => { g.rect(x - r, y - r, 2 * r, 2 * r); g.ellipse(x - r * .26, y - r * .3, r * 1.06, r * 1.06, 0, 0, TAU, true) }); g.restore(); g.restore()
    l.push([0, () => { // 坑和旗
      const m = g.createLinearGradient(0, H * .75, 0, H); m.addColorStop(0, '#b9b6da'); m.addColorStop(.5, '#7773b4'); m.addColorStop(1, '#3a367e'); g.globalAlpha = p * ss(.25, .8, u); shape(m, () => { g.moveTo(-9, H + 9); for (let x = -9; x <= W + 9; x += 9) { const k = mid + WAY * (x - W / 2); g.lineTo(x, ground(k) + (7 + 5 * sin(k / 37 / S)) * S) } g.lineTo(W + 9, H + 9) })
      g.globalAlpha = p; const a = me.from, b = LIFE[AT.moon + 1].from + W * .4
      seen(118 * S, a, b, (i, k) => { const w = (16 + 30 * hash(i + 2)) * S, xx = X(k + 50 * hash(i) * S), yy = ground(k) + (24 + 46 * hash(i + 5)) * S; shape('#7f7cae', () => oval(xx, yy, w, w * .24)); shape('#dcdaf0', () => oval(xx, yy + w * .09, w * .92, w * .17)); shape('#9a97c4', () => oval(xx, yy + w * .06, w * .8, w * .12)) })
      const fk = me.at - max(W * .27, 185 * S), fx = X(fk), fy = ground(fk); g.strokeStyle = '#f3f1ff'; stroke(4 * S, fx, fy + 2, fx, fy - 128 * S * up); const w = 82 * S * up, h = 54 * S * up, y0 = fy - 126 * S * up
      shape('#ff5a36', () => { g.moveTo(fx, y0); g.bezierCurveTo(fx - WAY * w * .35, y0 - 7 * S, fx - WAY * w * .6, y0 + 8 * S, fx - WAY * w, y0); g.lineTo(fx - WAY * w, y0 + h); g.bezierCurveTo(fx - WAY * w * .6, y0 + h + 8 * S, fx - WAY * w * .35, y0 + h - 7 * S, fx, y0 + h) })
      g.fillStyle = '#fff6e2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${34 * S * up}px Book,serif`; g.fillText('休', fx - WAY * w * .5, y0 + h * .53)
    }])
  },
  // 太阳照着眼皮
  (p, u, t, l) => {
    const me = LIFE[AT.doze], y = HY(), r = 186 * S * (W > 760 ? 1 : .82), x = X(me.at + max(W * .31, r + 122 * S)), yy = y - 74 * S + (1 - pop(u)) * 260 * S, z = (t % 15) / 15, w = (a, b) => ss(a, a + .05, z) * (1 - ss(b - .05, b, z))
    g.save(); g.beginPath(); g.rect(0, 0, W, y + 1); g.clip(); g.globalAlpha = p; shape('#ff6b2c', () => oval(x, yy, r, r)); lamp(x, yy, r * 1.75, hex('#ff8a4a'), .55 * p)
    g.translate(x, yy); g.scale(r, r); g.lineCap = 'round'; const or = w(.16, .52), ck = w(.5, .82)
    if (or > 0) { g.globalAlpha = p * or; shape('#ffd9a6', () => oval(0, 0, .91, .91)); for (let i = 0; i < 10; i++) { g.save(); g.rotate(i / 10 * TAU + t * .03); shape('#ff8a34', () => { g.moveTo(.07, 0); g.quadraticCurveTo(.5, -.255, .79, -.2); g.quadraticCurveTo(.86, 0, .79, .2); g.quadraticCurveTo(.5, .255, .07, 0) }); g.strokeStyle = 'rgba(255,220,170,.7)'; stroke(.012, .3, .02, .5, .03); stroke(.012, .5, -.06, .68, -.07); g.restore() } }
    if (ck > 0) { g.globalAlpha = p * ck; g.strokeStyle = '#fff1dc'; for (let i = 0; i < 12; i++) stroke(i % 3 ? .018 : .036, .8 * cos(i * PI / 6), .8 * sin(i * PI / 6), .9 * cos(i * PI / 6), .9 * sin(i * PI / 6)); stroke(.045, 0, 0, .42 * cos(t * .25), .42 * sin(t * .25)); stroke(.028, 0, 0, .68 * cos(t * 1.5), .68 * sin(t * 1.5)); shape('#fff1dc', () => oval(0, 0, .045, .045)) }
    g.restore(); g.save(); g.globalAlpha = p * .9; for (let i = 0; i < 26; i++) { const yk = y + (3 + i * 5.2) * S; if (yk > H * .76) break; const ww = r * (1.02 - i * .012) * (.55 + .5 * noise(i * 2.7 + t * .7)); shape(i % 3 ? '#ff8f6a' : '#ffb59a', () => g.roundRect(x - ww + 26 * S * sin(i + t * .8), yk, ww * 2, 2.6 * S, 1.3 * S)) } g.restore()
    g.globalAlpha = p * .8; g.lineCap = 'round'; seen(70 * S, me.from - W * .1, LIFE[AT.doze + 1].from + W * .5, (i, k) => { const x = X(k + 60 * hash(i) * S), y0 = H * .742 + (34 + 120 * hash(i + 4)) * S, n = (22 + 44 * hash(i + 8)) * S; g.strokeStyle = hash(i) > .6 ? '#ffc9ae' : '#a9cbe0'; g.lineWidth = 2.6 * S; g.beginPath(); g.moveTo(x - n, y0); g.quadraticCurveTo(x, y0 - 6 * S * sin(t + i), x + n, y0 + 1); g.stroke() })
    for (let i = 0; i < 6; i++) { const z = (t * .018 + hash(i + 31)) % 1; g.globalAlpha = p * sin(PI * z); fly(W * (.5 + WAY * (z * 1.1 - .55)), H * (.42 + .1 * hash(i + 2)), (12 + 7 * hash(i)) * S, .2 + .8 * sin(t * 7 + i * 2), WAY, '#fffaf0') }
  },
  // 又七岁了
  (p, u, t, l) => {
    const me = LIFE[AT.child], y = HY(), up = pop(u) * p, a = me.from - W * .1, b = LIFE[N].from + W * .7
    g.globalAlpha = p; seen(74 * S, a, b, (i, k) => {
      if (hash(i + 3) < .2) return; const w = (46 + 26 * hash(i)) * S, h = (32 + 44 * hash(i + 8)) * S * up, x = X(k) - w / 2; g.globalAlpha = p; shape(hash(i) > .5 ? '#c8702a' : '#b25a20', () => { g.rect(x, y - h, w, h + 2); g.rect(x + w * .2, y - h - 7 * S * up, w * .14, 8 * S) })
      shape('#fff0ae', () => { for (let c = 0; c < 4; c++) for (let r = 0; r * 15 * S < h - 14 * S; r++) if (hash(i * 9 + c * 3.3 + r) > .42) g.rect(x + w * (.1 + .22 * c), y - h + (7 + 15 * r) * S, w * .13, 8 * S) })
      if (hash(i + 5) > .45) { g.lineCap = 'round'; for (let n = 0; n < 9; n++) { const q = (n / 9 + t * .06) % 1; g.globalAlpha = p * .5 * sin(PI * q); shape('#fff6da', () => oval(x + w * .27 + sin(q * 5 + t * .5 + i) * 12 * S * q + 20 * q * S, y - h - (10 + 108 * q) * S, (4 + 13 * q) * S, (4 + 10 * q) * S)) } }
    })
    // 楼上有人在喊
    flat(me.at + max(W * .395, 335 * S), up, p, t, ['#a34c1a', '#8a3d14', '#ffeaa0', '#ffd257'], true)
    l.push([1, () => { // 风筝
      const x = X(man.k), gy = ground(man.k), hx = x + face() * TALL * .17, hy = gy - TALL * .71, far = W > 760 ? 330 : 128, kx = x + WAY * (far + 18 * sin(t * .9)) * S, ky = gy - TALL * (W > 760 ? 2.35 : 1.55) + 17 * sin(t * 1.3) * S, s = 31 * S * up; g.globalAlpha = p
      g.strokeStyle = 'rgba(90,40,14,.8)'; g.lineWidth = 1.4 * S; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + kx) / 2 + WAY * 18 * S, (hy + ky) / 2 + 40 * S, kx, ky); g.stroke()
      g.save(); g.translate(kx, ky); g.rotate(WAY * (.5 + .12 * sin(t * 1.7))); g.lineWidth = 5 * S; g.lineCap = 'round'; for (const [n, c] of [[-1, '#16a0a6'], [1, '#e8375a']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(0, s * 1.2); g.bezierCurveTo(n * 12 * S + 9 * sin(t * 3) * S, s * 2, n * -10 * S, s * 2.7, n * 8 * S + 13 * sin(t * 3 + 1) * S, s * 3.6); g.stroke() }
      shape('#e8375a', () => { g.moveTo(0, -s * 1.15); g.lineTo(s * .85, 0); g.lineTo(0, s * 1.3); g.lineTo(-s * .85, 0) }); shape('#16a0a6', () => { g.moveTo(0, -s * 1.15); g.lineTo(s * .85, 0); g.lineTo(0, 0) }); shape('#fff3dc', () => { g.moveTo(0, 0); g.lineTo(-s * .85, 0); g.lineTo(0, s * 1.3) }); g.restore()
    }], [3, () => { // 高草
      g.globalAlpha = p; for (const [z, c, hh] of [[0, '#d9831d', 62], [40, '#8f4712', 44]]) shape(c, () => seen(8.5 * S, a + W * .15, b, (i, k) => { const r = hash(i + z), th = noise(i / 19 + z); if (r > th * 1.5) return; const h = (16 + hh * th * r + 20 * hash(i + z + 2)) * S * up, x = X(k), y0 = ground(k) + (z ? 26 : 12) * S, q = (sin(t * 1.5 + k * .012) * .22 + .12) * h; g.moveTo(x - 1.6 * S, y0); g.quadraticCurveTo(x + q * .2, y0 - h * .6, x + q, y0 - h); g.quadraticCurveTo(x + q * .3 + 2 * S, y0 - h * .55, x + 1.9 * S, y0); if (r > .3) oval(x + q, y0 - h, 2.6 * S, 7.5 * S, .5) }))
      g.strokeStyle = '#7a2c10'; for (let i = 0; i < 8; i++) { const x = X(me.at + (hash(i + 4) - .5) * W + 60 * sin(t * .4 + i * 2)), yy = H * (.5 + .12 * hash(i + 6)) + 13 * sin(t * 1.1 + i), s = 9 * S; g.globalAlpha = p; stroke(2.4 * S, x - s, yy, x + s, yy + 1); g.globalAlpha = p * .55; shape('#fff6da', () => { const f = .5 + .5 * abs(sin(t * 22 + i)); oval(x + s * .3, yy - 4 * S * f, 2.6 * S, 7 * S * f); oval(x + s * .3, yy + 4 * S * f, 2.6 * S, 7 * S * f) }) }
    }])
  },
  // 好几辈子，一起往家走
  (p, u, t, l) => {
    const y = HY(), up = pop(u) * p, a = LIFE[N].from - W * .2, b = L + W, gone = 1 - spent, party = p * (1 - ss(.35, .95, spent))
    for (let i = 0; i < 90; i++) { const x = hash(i + 1) * W, yy = H * .5 * hash(i + 300); g.globalAlpha = p * (.4 + .4 * sin(t * 2 + i)); shape('#fff6e2', () => oval(x, yy, 1.3 * S, 1.3 * S)) }
    g.globalAlpha = 1; whale(X(LIFE[N].at - max(W * .30, 215 * S) + 26 * sin(t * .23) * S), H * .425 + 10 * sin(t * .7) * S, 235 * S, .05 * sin(t * .7 + 1), WAY, '#1c8f9e', '#dff5ea', party * .9)
    g.globalAlpha = party; shape('#1c0f38', () => seen(12.5 * S, a, b, (i, k) => { const r = (5.2 + 1.8 * hash(i)) * S, h = (12 + 9 * hash(i + 4)) * S * up; oval(X(k), y - h, r, r); g.rect(X(k) - r * 1.2, y - h, r * 2.4, h + 2) }))
    seen(15 * S, a, b, (i, k) => { if (hash(i + 81) < .3) return; const x = X(k), y0 = y - (26 + 18 * hash(i + 6)) * S * up, an = sin(t * 2.3) * .5 + (hash(i) - .5) * .4, c = FIVE[floor(hash(i + 17) * 5)], x1 = x + 13 * S * sin(an), y1 = y0 - 13 * S * cos(an); g.globalAlpha = party; g.strokeStyle = rgb(mix(c, CREAM, .4)); g.lineCap = 'round'; stroke(2.4 * S, x, y0, x1, y1); glow.strokeStyle = rgb(c, .5 * party); glow.lineWidth = 6 * S; glow.beginPath(); glow.moveTo(x, y0); glow.lineTo(x1, y1); glow.stroke() })
    glow.lineCap = 'round'; for (let i = 0; i < 7; i++) { // 烟花
      const T = 3.6, z = t / T + i / 7, n = floor(z), f = z - n, sd = n * 7 + i, x = W * (.06 + .88 * hash(sd)), yy = H * (.10 + .30 * hash(sd + 3)), c = FIVE[(i + n) % 5], R = (70 + 95 * hash(sd + 5)) * S
      if (f < .22) { const q = f / .22; glow.strokeStyle = rgb(CREAM, .7 * party); glow.lineWidth = 2.5; glow.beginPath(); glow.moveTo(x, lerp(y, yy, q)); glow.lineTo(x, lerp(y, yy, q) + 26 * S * (1 - q)); glow.stroke(); continue }
      const q = (f - .22) / .78, rr = R * (1 - Math.pow(1 - q, 3)), al = (1 - q) ** 1.3 * party * lerp(.12, 1, ss(R * .7, R * 1.2, abs(x - X(LIFE[N].at)) - LIFE[N].w / 2)); lamp(x, yy, R * 1.5, c, .34 * al)
      for (let j = 0; j < 30; j++) { const an = j / 30 * TAU, r2 = rr * (j % 2 ? 1 : .62), dx = cos(an), dy = sin(an), dr = 40 * q * q * S; glow.strokeStyle = rgb(j % 2 ? c : mix(c, CREAM, .6), al); glow.lineWidth = 3.2 * S; glow.beginPath(); glow.moveTo(x + dx * r2 * .74, yy + dy * r2 * .74 + dr * .7); glow.lineTo(x + dx * r2, yy + dy * r2 + dr); glow.stroke() }
    }
    flat(HOME + 100 * S, 1, p, t, ['#2a1f52', '#1b1440', '#ffdf9a', '#ffcf6b'], false)
    l.push([0, () => { // 他们跟在后面
      const go = 1 - man.stop, wide = W > 760, T = TALL * BIG.all, step = T * .80, near = [-.62, .78, -1.42, 1.5, -2.5, 2.5]
      const say = [['child', GOLD, CORAL, { dogcol: CREAM, dog: 1 }], ['moon', hex('#efecff'), VIOLET, {}], ['pair', PINK, CORAL, { other: hex('#ffc3d6'), acc2: hex('#9a8cff') }], ['captain', TEAL, GOLD, { coat: hex('#0f8792') }], ['bird', hex('#4f7df0'), hex('#a9c2ff'), {}], ['singer', CORAL, GOLD, { hair: hex('#2fd6c3'), skin: '#ffd2b0' }]]
      let k = man.k - step * .3
      say.forEach(([n, c, acc, o], i) => { k -= step * (n === 'moon' ? 1.08 : n === 'pair' ? 1.05 : n === 'captain' ? 1.25 : n === 'bird' ? 1.1 : 1); if (!wide) k = man.k + near[i] * T; const q = ss(.08 + .09 * i, .4 + .09 * i, u) * p, d = clamp(spent * 2 - i * .15), x = X(k); if (x < -220 || x > W + 220) return
        g.globalAlpha = q * (1 - ss(.1, .7, d)); if (d < .7) WHO[n](x, ground(k) + (i % 2 ? 5 : -3) * S, T * (.97 + .03 * (i % 2)), { ph: man.k / (T * .1225) + i * 1.3, go, dir: face(), now: t + i * .37, col: c, acc, hop: .55, ...o })
        if (d > 0 && d < 1) for (let j = 0; j < 46; j++) { const e = d * (.7 + .6 * hash(j + i * 50)), xx = x + (hash(j + i * 9) - .5) * TALL * (.5 + 1.3 * e) + sin(e * 6 + j) * 9, yy = ground(k) - TALL * (hash(j + 5) * 1.05 + 1.9 * e * e), s = (2 + 3.6 * hash(j)) * S; g.globalAlpha = q * sin(PI * clamp(e * .92)); shape(rgb(j % 4 ? c : acc), () => oval(xx, yy, s, s)); if (j % 3 === 0) lamp(xx, yy, 17 * S, c, .5 * g.globalAlpha) }
      })
    }], [3, () => bits(60, t * .5, p * gone, 90, i => FIVE[i % 5], (s, r) => { g.moveTo(-5 * s, 0); g.quadraticCurveTo(0, -5 * s * abs(cos(r)) - .5, 5 * s, 0); g.quadraticCurveTo(0, 2.6 * s, -5 * s, 0) })])
  },
]
function bits(n, t, p, drift, col, f) { for (let i = 0; i < n; i++) { const v = .05 + .06 * hash(i + 2), y = ((hash(i + 40) + t * v) % 1) * H * .86 - 20, x = ((hash(i) * (W + 200) - WAY * mid * .55 + drift * sin(t * .7 + i) + t * 22) % (W + 200) + W + 200) % (W + 200) - 100; g.save(); g.translate(x, y); g.rotate(t * (.6 + hash(i)) + i); g.globalAlpha = p * (1 - ss(H * .7, H * .85, y)); shape(css(col(i)), () => f((.7 + .8 * hash(i + 7)) * S, t * 3 + i)); g.restore() } }
function flat(k, up, p, t, c, call) { // 一栋老楼。小时候楼上有人喊吃饭的，和现在到家的，是同一扇窗
  const w = 300 * S, fl = 158 * S * up, h = fl * 4, x = X(k) - w / 2, b = ground(k) + 4, dc = WAY > 0 ? 0 : 2; if (x > W + 60 || x < -w - 60) return
  glow.save(); glow.globalCompositeOperation = 'source-over'; glow.fillStyle = `rgba(0,0,0,${p})`; glow.fillRect(x, b - h, w, h); glow.restore()
  g.globalAlpha = p; shape(c[0], () => { g.rect(x, b - h, w, h); g.rect(x - 9 * S, b - h - 8 * S, w + 18 * S, 12 * S); g.rect(x + w * .68, b - h - 34 * S * up, 30 * S, 30 * S * up) })
  g.globalAlpha = p * .5; shape(c[1], () => { for (let r = 1; r < 4; r++) g.rect(x, b - h + fl * r - 2 * S, w, 4 * S) })
  for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) {
    if (r === 3 && q === dc) continue
    const ww = w * .2, hh = fl * .5, xx = x + w * (.095 + .305 * q), yy = b - h + fl * (r + .2), me = r === 1 && q === 1, on = me ? (call ? 1 : lamp0) : hash(r * 5 + q + (call ? 0 : 9)) > (call ? .5 : .72) ? 1 : 0
    g.globalAlpha = p; shape(c[1], () => g.rect(xx, yy, ww, hh)); if (on) { g.globalAlpha = p * on * (me ? 1 : call ? .72 : .4); shape(me ? '#fff2b0' : c[2], () => g.rect(xx + 3 * S, yy + 3 * S, ww - 6 * S, hh - 6 * S)); lamp(xx + ww / 2, yy + hh / 2, (me ? 170 : 50) * S, hex('#ffce73'), (me ? .62 : .14) * on * p) }
    g.globalAlpha = p; if (!me || !on) { g.strokeStyle = css(c[1]); g.lineCap = 'butt'; stroke(3 * S, xx + ww / 2, yy, xx + ww / 2, yy + hh) }
    if (me && on > .02) { // 窗里的人
      g.save(); g.translate(xx + ww * .5, yy + hh); g.scale(-WAY * hh * .92, hh * .92); g.globalAlpha = p * (call ? 1 : ss(.5, 1, on)); g.lineCap = g.lineJoin = 'round'; const m = call ? '#7a2408' : '#2a1f52'; g.strokeStyle = m
      shape(m, () => { oval(-.06, -.7, .13, .155); g.moveTo(-.3, 0); g.quadraticCurveTo(-.3, -.5, -.06, -.52); g.quadraticCurveTo(.18, -.5, .18, 0) }); if (call) { shape('#e8375a', () => { g.moveTo(-.22, 0); g.lineTo(-.18, -.34); g.lineTo(.06, -.34); g.lineTo(.1, 0) }); const a = 2.45 + .5 * sin(t * 6.5); stroke(.1, .1, -.42, .1 + .24 * sin(1.9), -.42 + .24 * cos(1.9), .1 + .24 * sin(1.9) + .34 * sin(a), -.42 + .24 * cos(1.9) + .34 * cos(a)) } g.restore()
    } else if (call && r < 3 && hash(r * 3 + q * 7 + 1) > .45) { const col = ['#e8375a', '#16a0a6', '#fff3dc'][(r + q) % 3]; g.strokeStyle = css(c[1]); stroke(2 * S, xx - 6 * S, yy + hh + 9 * S, xx + ww + 6 * S, yy + hh + 9 * S); shape(col, () => { for (let n = 0; n < 3; n++) { const sx = xx + n * .34 * ww, sh = (18 + 9 * (n * 7 % 3)) * S, d = 3 * sin(t * 2 + n + r) * S; g.moveTo(sx, yy + hh + 9 * S); g.lineTo(sx + ww * .27, yy + hh + 9 * S); g.lineTo(sx + ww * .27 + d, yy + hh + 9 * S + sh); g.lineTo(sx + d, yy + hh + 9 * S + sh) } }) }
    g.globalAlpha = p; shape(c[1], () => g.rect(xx - 6 * S, yy + hh, ww + 12 * S, 6 * S))
  }
  const dw = w * .23, dx = x + w * (.08 + .305 * dc), dh = fl * .93 // 门，他走得进去
  g.globalAlpha = p; shape(c[1], () => { g.rect(dx, b - dh, dw, dh); g.rect(dx - 12 * S, b - dh - 8 * S, dw + 24 * S, 9 * S) }); if (!call && door > 0) { g.globalAlpha = p * door; shape('#ffe3a0', () => g.rect(dx + 4 * S, b - dh + 5 * S, dw - 8 * S, dh - 5 * S)); lamp(dx + dw / 2, b - dh * .45, 230 * S, hex('#ffcf78'), .7 * door * p) }
}

const phase = () => man.k / (TALL * .1225), face = () => WAY * man.face
let spent = 0, door = 0, lamp0 = 0
function world(t, i, front, e) {
  const list = [], up = n => n === 0 ? 1 : n <= i ? 1 : n === i + 1 ? front : 0, pres = n => ss(.04, .5, up(n)) * (n < N ? 1 - ss(.02, .42, up(n + 1)) : 1), go = 1 - man.stop
  const near = mix(LIFE[i].c[3], LIFE[min(i + 1, N)].c[3], ss(0, .6, front)), tall = lerp(LIFE[i].grass, LIFE[min(i + 1, N)].grass, ss(.1, .6, front))
  for (let n = max(0, i); n <= min(N, i + 1); n++) { const p = pres(n); if (p > .004) { g.save(); DRAW[n](p, up(n), t, list); g.restore(); g.globalAlpha = 1 } }
  const me = (n, a) => { // 走着走着，换了一个人
    if (a < .01) return
    const id = LIFE[n].id, h = TALL * (BIG[id] || 1), x = X(man.k), y = ground(man.k) + 1, o = { ph: man.k / (h * .1225), go, dir: face(), now: t, a: a * man.there }
    if (id === 'clerk') WHO.clerk(x, y, h, { ...o, col: '#3c4041', acc: CORAL })
    if (id === 'singer') WHO.singer(x, y, h, { ...o, col: '#2a0a2e', skin: '#ffd2b0', acc: '#ffc02e', hair: '#2fd6c3' })
    if (id === 'bird') WHO.bird(x, y, h, { ...o, col: LAPIS, acc: '#5b82e0' })
    if (id === 'doze') { ferry(x, y, a * man.there, t); WHO.doze(x - face() * 8 * S, y - 27 * S + 2 * sin(t * 1.1) * S, TALL * .98, { ...o, col: '#1f3a52', acc: '#ff7a3c' }) }
    if (id === 'captain') WHO.captain(x, y, h, { ...o, col: '#04212d', coat: '#0b3a52', acc: '#ffc94a' })
    if (id === 'pair') { const past = max(0, man.k - (LIFE[n + 1].from - TALL * .3)); WHO.pair(x, y, h, { ...o, col: '#3b1430', other: '#7a2c58', acc: '#e8375a', acc2: '#fff3dc', both: 1 - ss(TALL * .4, TALL * 1.9, past), lag: past }) }
    if (id === 'moon') WHO.moon(x, y, h, { ...o, col: '#f6f3ff', acc: '#ff5a36', pack: '#a9a5d6' })
    if (id === 'child') WHO.child(x, y, h, { ...o, col: '#5a230b', acc: '#e8375a', kite: 1, dogcol: '#7d3a12' })
    if (id === 'all') WHO.clerk(x, y, h, { ...o, dir: spent || go > .5 ? o.dir : -o.dir, col: '#fff3dc', skin: '#ffd2b0', hair: '#ff8a5c', trousers: '#ffcf9a', acc: CORAL, wave: spent ? 0 : 1 - go }) // 停下来，回头等他们
  }
  const sw = ss(.0, .13, front); list.push([1.5, () => { if (i < N) { me(i, 1 - ss(.45, 1, sw)); me(i + 1, ss(0, .55, sw)) } else me(N, 1); if (sw > .01 && sw < .99) burst(LIFE[i + 1].c[1], sw) }])
  list.push([1.6, () => { if (tall < .02) return; g.globalAlpha = 1; const wind = sin(t * .55) * .5 + sin(t * .23 + 2) * .5; g.fillStyle = rgb(near); g.beginPath(); seen(5 * S, 0, 1e9, (i, k0) => { const th = noise(i / 23); if (hash(i + .61) > th * th * 1.25) return; const k = k0 + 4 * hash(i), r = hash(i + .37), x = X(k), y = ground(k) + 2.5, h = (5 + 17 * r * r * th) * S * tall, ln = h * ((hash(i + .83) - .42) * 1.1 + wind * .22), w = (.7 + .6 * r) * S; g.moveTo(x - w, y); g.quadraticCurveTo(x + ln * .12 - w * .5, y - h * .62, x + ln, y - h); g.quadraticCurveTo(x + ln * .12 + w * .7, y - h * .55, x + w, y) }); g.fill() }])
  list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => { g.save(); f(); g.restore() })
}
function burst(c, q) { const x = X(man.k), y = ground(man.k) - TALL * .5; for (let i = 0; i < 40; i++) { const a = hash(i) * TAU, r = TALL * (.25 + .9 * q) * (.5 + .7 * hash(i + 9)), s = (2 + 7 * hash(i + 4)) * S * (1 - q); g.globalAlpha = 1 - q; shape(rgb(i % 3 ? c : FIVE[i % 5]), () => oval(x + cos(a) * r, y + sin(a) * r * .9, s, s)) } }

// ---- 白纸上留下来的几个
let KEPT = []
function kept(t) {
  const y = H * (W <= 760 ? .845 : .85), h = TALL * (W <= 760 ? .88 : 1.04)
  for (const [n, k, o] of KEPT) { const x = X(k); if (x < -h || x > W + h) continue; g.globalAlpha = .3; shape(css(n === 'child' ? GOLD : o.col), () => { oval(x, y + 1.5 * S, h * .5, 3.4 * S); oval(x - WAY * h * .3, y + 5 * S, h * .42, 2.2 * S) }); g.globalAlpha = 1; WHO[n](x, y, h, { ph: 0, go: 0, dir: face(), now: t, a: 1, ...o }) }
}

// ---- 翻到哪里，走到哪里
const SLIT = () => EM * .4, PAD = () => EM * (W > 760 ? .55 : .42), RATE = 1.5
let kA = 0, kB = 0, OPEN = 1, WALK = 1, REST = 1, PAN = 1
function lay() {
  LEN = max(W * .98, 640 * S); X0 = 34 * S
  let k = X0 + max(W * .36, 210 * S)
  LIFE.forEach((l, i) => { l.w = l.el.offsetWidth; if (!i) { l.at = max(X0 + W * .09, l.w / 2 + 36); return } l.from = k; l.at = k + LEN * .53; k += LEN })
  HOME = k - LEN * .08; L = HOME + max(W * .62, 330 * S)
  OPEN = H * .9; WALK = (HOME - X0) / RATE; REST = H * 1.15
  const last = $('last'), wide = last.offsetWidth, box = last.getBoundingClientRect(), off = el => { const b = el.getBoundingClientRect(); return zh ? box.right - b.right : b.left - box.left }
  PAN = L + max(W * .45, wide + 24 - W * .5) - (HOME + W * .07)
  document.querySelectorAll('#last [id]').forEach(el => el.k = L + off(el))
  const put = (id, n, d, o) => { const el = $(id); return [n, el.k + (d < 0 ? el.offsetWidth * -d : d * S), o] }
  KEPT = [put('us', 'singer', -.5, { col: CORAL, skin: '#f3c6a4', neck: '#8a3a1a', acc: GOLD, hair: hex('#16a0a6') }), put('ruri', 'bird', -.42, { col: LAPIS, acc: '#7d9df0' }), put('sun', 'doze', -.5, { col: hex('#2d5f85'), acc: '#ff7a3c' }), put('tools', 'captain', -.5, { col: TEAL, coat: hex('#0c7f88'), acc: GOLD }), put('write', 'child', -.45, { col: hex('#d98a10'), acc: CORAL, dogcol: hex('#9a5a12') })]
  document.body.style.height = OPEN + WALK + REST + PAN / RATE + H * 1.1 + 'px'
}
const yOf = id => {
  if (id === 'top') return 0
  const l = LIFE.find(l => l.id === id); if (l) return OPEN + clamp((l.at - W * .07 - X0) / RATE, 0, WALK)
  const el = $(id); return el && el.k ? OPEN + WALK + REST + clamp((el.k + W * (W <= 760 ? .5 : .36) - (W <= 760 ? 26 : 0) - (HOME + W * .07)) / RATE, 0, PAN / RATE) : null
}
const goto = (id, now) => { const y = yOf(id); if (y !== null) scrollTo({ top: y, behavior: now || still ? 'instant' : 'smooth' }) }

let cy = 0, last = 0, clock = still ? 41.3 : 0, songPhase
function frame(ms) {
  const dt = min(.05, (ms - last) / 1000 || 0); last = ms; clock += still ? 0 : dt
  const was = cy, leap = abs(scrollY - cy) > H * 5; cy += (scrollY - cy) * (still || leap ? 1 : min(1, dt * 8)); if (abs(scrollY - cy) < .3) cy = scrollY
  const speed = dt ? (cy - was) / dt : 0, o = ease(clamp(cy / OPEN)), q = max(0, cy - OPEN), e = max(0, q - WALK)
  if (abs(speed) > 14) man.face = speed < 0 ? -1 : 1
  man.stop += ((q > 0 && !e && abs(speed) > 14 ? 0 : 1) - man.stop) * min(1, dt * 9)
  man.k = X0 + min(q, WALK) * RATE
  spent = ss(H * .12, H * .95, e); door = ss(H * .02, H * .1, e) * (1 - ss(H * .3, H * .42, e)); man.there = 1 - ss(H * .1, H * .22, e); lamp0 = ss(H * .4, H * .5, e)
  let i = 0; while (i < N && man.k >= LIFE[i + 1].from + LEN * .36) i++
  const front = i < N ? clamp((man.k - LIFE[i + 1].from) / (LEN * .36)) : 0, sea = i === AT.captain ? 1 - front : i === AT.captain - 1 ? ss(.2, 1, front) : 0
  tilt = still ? 0 : sea * sin(clock * .85) * .021
  kA = 0; kB = o < 1 ? lerp(SLIT(), X0 + W * .57 + 40, o) : L
  mid = o < 1 ? lerp(SLIT() / 2, X0 + W * .07, o) : man.k + W * .07 + clamp((e - REST) * RATE, 0, PAN)

  const xa = X(kA), xb = X(kB), l = min(xa, xb), r = max(xa, xb), show = clamp(cy / OPEN * 9)
  const nowat = LIFE[front > .3 ? i + 1 : i]; document.body.classList.toggle('night', !!(nowat.lit || nowat.foot) && l < W * .5 && r > W * .5)
  $('music').classList.toggle('lit', !!nowat.lit && (zh ? l < W * .05 : r > W * .95))
  const scene = o < .6 ? 'top' : e >= REST ? 'paper' : lamp0 > .4 ? 'lamp' : e > H * .1 ? 'door' : nowat.id
  const phaseNow = window.walkMusic?.(scene, man.stop < .55)
  songPhase = still ? null : phaseNow
  LIFE.forEach((h, n) => {
    const x = X(h.at); h.el.style.visibility = o > .55 && x > -h.w && x < W + h.w ? 'visible' : 'hidden'
    h.el.style.opacity = (n ? n === i + 1 ? ss(.42, .8, front) : 1 : ss(.6, 1, o)) * (n === i && n < N ? 1 - ss(.12, .45, front) : 1) * (n === N ? 1 - ss(H * .1, H * .5, e) : 1); h.el.style.transform = `translateX(${(x - h.w / 2).toFixed(1)}px)`
  })
  g = ink; ink.clearRect(0, 0, W, H); glow.globalCompositeOperation = 'source-over'; glow.clearRect(0, 0, W, H); glow.fillStyle = '#000'; glow.fillRect(0, 0, W, H); glow.globalCompositeOperation = 'lighter'
  if (show > 0) { for (const c of [ink, glow]) { c.save(); c.beginPath(); c.rect(l, 0, r - l, H); c.clip() } ink.globalAlpha = show; world(clock, i, front, e); glow.restore(); ink.restore(); if (show < 1) { ink.save(); ink.globalCompositeOperation = 'destination-in'; ink.fillStyle = `rgba(0,0,0,${show})`; ink.fillRect(0, 0, W, H); ink.restore() } }
  if (o === 1 && (zh ? xb > -20 : xb < W + 20)) kept(clock)
  const seam = show > 0 ? 1 - show : still ? .9 : .72 + .28 * sin(clock * .9)
  U ? brush(clock, l, r, show, seam, i, front) : plain(l, r, show, i, front)

  const A = $('a'), B = $('b'), p = PAD(), put = (el, x) => el.style.transform = `translateX(${x.toFixed(1)}px)`
  if ((o === 1) !== home) { home = o === 1; B.style.top = home ? 'var(--page)' : '' }
  put(A, zh ? xa + p : xa - p - A.offsetWidth); put(B, zh ? xb - p - B.offsetWidth : xb + p)
  put($('front'), zh ? xa : xa - W / 2); put($('back'), zh ? xb - W / 2 : xb); put($('last'), zh ? xb - $('last').offsetWidth : xb)
  const f = W <= 760 ? 1 - ss(0, .16, o) : 1
  $('front').style.opacity = f; $('front').style.visibility = f > .01 && xa > -W && xa < W * 2 ? 'visible' : 'hidden'
  $('back').style.opacity = f; $('back').style.visibility = o < 1 && f > .01 ? 'visible' : 'hidden'; $('last').style.visibility = o === 1 && xb > -$('last').offsetWidth && xb < W + $('last').offsetWidth && e ? 'visible' : 'hidden'
  $('gap').style.visibility = $('cue').style.visibility = cy < 4 ? 'visible' : 'hidden'
  mark(o, e)
  requestAnimationFrame(frame)
}
let marked = '', home = false, aim = null
function mark(o, e) {
  let at = o === 1 ? 'clerk' : 'top'
  if (e > REST) for (const id of ['us', 'work', 'tools', 'write']) if (mid - W * (W <= 760 ? .3 : .34) + 60 > $(id).k) at = id
  if (e >= REST + PAN / RATE - 6) at = 'write'
  if (aim && abs(scrollY - aim[1]) < 3) at = aim[0]; else aim = null
  if (at === marked) return
  marked = at; document.querySelectorAll('#foot a').forEach(a => a.getAttribute('href') === '#' + at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
}

$('gap').onclick = () => goto('clerk')
$('foot').onclick = e => { const a = e.target.closest('a'); if (!a || 'go' in a.dataset) return; e.preventDefault(); const id = a.getAttribute('href').slice(1); history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id); goto(id, true); aim = [id, scrollY] }
addEventListener('keydown', e => { const f = zh ? 'ArrowLeft' : 'ArrowRight', b = zh ? 'ArrowRight' : 'ArrowLeft'; if (e.key === f || e.key === b) { e.preventDefault(); scrollBy({ top: (e.key === f ? 1 : -1) * H * .4, behavior: still ? 'instant' : 'smooth' }) } })
$('stage').addEventListener('focusin', e => { const s = e.target.closest('#last [id]'); $('stage').scrollLeft = 0; if (s && e.target.matches(':focus-visible')) goto(s.id) })
let wide = 0
addEventListener('resize', () => { if (innerWidth === wide && abs(innerHeight - H) < 130) return; const at = scrollY / (document.body.offsetHeight - H || 1); measure(); lay(); wide = innerWidth; scrollTo({ top: at * (document.body.offsetHeight - H), behavior: 'instant' }) })
history.scrollRestoration = 'manual'
document.fonts.ready.then(() => { measure(); lay(); wide = innerWidth; if (location.hash) { goto(location.hash.slice(1), true); cy = scrollY } requestAnimationFrame(frame) })
