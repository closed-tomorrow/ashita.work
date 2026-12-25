// 《绕到灯亮》 各声部共用一只钟。翻页决定谁在弹，不决定弹到哪儿了。
;(() => {
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  const button = document.getElementById('music')
  const chinese = document.documentElement.lang !== 'en'
  const label = button.querySelector(chinese ? '[data-l=zh]' : '[data-l=en]')
  const name = label.textContent
  const title = chinese ? '播放《绕到灯亮》' : 'Play the music'
  const beat = 60 / 88
  // 琴、脚步（拨弦与刷鼓）、泛音。停步时仍留一点脉搏。
  const levels = {
    top:     [.88, 0, .10],
    clerk:   [1, .38, .16],
    singer:  [1, .78, .92],
    bird:    [.92, .28, .86],
    captain: [1, .69, .64],
    pair:    [1, .62, .39],
    moon:    [.72, .09, 1],
    doze:    [.88, .41, .60],
    child:   [1, .46, .56],
    all:     [1, .66, .76],
    door:    [.25, 0, .08],
    lamp:    [.38, 0, 0],
    paper:   [.42, 0, 0]
  }

  let ctx, master, loading, buffers, loops, start, pauseTimer, phrase
  let on = false, scene, moving, movingUntil = 0
  let lastLamp = -10, quietUntil = 0
  const gain = (to, value) => {
    const node = ctx.createGain()
    node.gain.value = value
    node.connect(to)
    return node
  }

  async function load(file) {
    const res = await fetch('music/' + file + '.mp3')
    if (!res.ok) throw Error(file + ' ' + res.status)
    const audio = await ctx.decodeAudioData(await res.arrayBuffer())
    if (audio.duration < (file === 'lamp' ? 8 : 128) * beat - .05) throw Error('Incomplete ' + file)
    return audio
  }

  function begin() {
    if (loops) for (const { source } of loops) source.stop()
    const when = ctx.currentTime + .04
    start = when + .08 // 循环接缝放在第一拍前 80 毫秒的休止处
    loops = buffers.slice(0, 3).map(buffer => {
      const source = ctx.createBufferSource(), volume = gain(master, 0)
      source.buffer = buffer
      source.loop = true
      source.loopEnd = 128 * beat
      source.connect(volume)
      source.start(when)
      return { source, volume }
    })
  }

  function arrange() {
    const now = ctx.currentTime
    levels[scene].forEach((value, i) => {
      if (!moving) {
        if (i === 1) value *= .58
        if (i === 2) value *= .68
      }
      loops[i].volume.gain.setTargetAtTime(quietUntil ? 0 : value, now, quietUntil ? .048 : .43)
    })
  }

  // 路上的钟琴已在谱中。只有窗灯单独出声，此时三层伴奏都已退下。
  function lightWindow(now) {
    const source = ctx.createBufferSource()
    source.buffer = buffers[3]
    phrase = gain(master, 1)
    source.connect(phrase)
    source.start(now + .22)
    lastLamp = now
    quietUntil = now + 4 * beat
  }

  window.walkMusic = (place, walking) => {
    if (!on || !loops || ctx.state !== 'running') return
    const now = ctx.currentTime
    // 连续几次滚轮之间的空隙不算停步，避免鼓声跟着手指忽强忽弱。
    if (walking) movingUntil = now + beat
    const go = now < movingUntil
    const home = place === 'lamp' || place === 'paper'
    let change = place !== scene || moving !== go
    if (place === 'lamp' && (scene === 'door' || scene === 'all') && now - lastLamp > 4) {
      lightWindow(now)
    }
    if (quietUntil && (!home || now >= quietUntil)) {
      if (home) begin() // 白纸上，琴从开头低一个八度再说一遍
      else phrase.gain.setTargetAtTime(0, now, .04)
      quietUntil = 0
      change = true
    }
    if (change) {
      scene = place
      moving = go
      arrange()
    }
    return (now - start) / beat * 2 * Math.PI
  }

  function stop() {
    on = false
    button.setAttribute('aria-pressed', 'false')
    button.removeAttribute('aria-busy')
    button.title = title
    if (!ctx) return
    master.gain.setTargetAtTime(0, ctx.currentTime, .025)
    pauseTimer = setTimeout(() => ctx.suspend(), 150)
  }

  async function play() {
    clearTimeout(pauseTimer)
    on = true
    button.setAttribute('aria-pressed', 'true')
    button.setAttribute('aria-busy', 'true')
    button.title = chinese ? '暂停《绕到灯亮》' : 'Pause the music'
    label.textContent = name
    try {
      if (!ctx) {
        ctx = new Context()
        master = gain(ctx.destination, 0)
      }
      const resumed = ctx.resume()
      loading ??= Promise.all(['piano', 'steps', 'sky', 'lamp'].map(load))
      const [, audio] = await Promise.all([resumed, loading])
      if (!on) return
      buffers = audio
      if (!loops) begin()
      if (document.hidden) ctx.suspend()
      master.gain.setTargetAtTime(.76, ctx.currentTime, .055)
      button.removeAttribute('aria-busy')
    } catch (error) {
      loading = null
      stop()
      label.textContent = chinese ? '再听' : 'Retry'
      button.title = chinese ? '音乐未能播放，点击重试' : 'Music unavailable. Click to retry.'
      console.warn('Music unavailable', error)
    }
  }

  button.title = title
  button.setAttribute('aria-label', chinese ? '听着走，背景音乐《绕到灯亮》' : 'Listen to background music')
  button.hidden = false
  button.onclick = () => {
    if (on) stop()
    else play()
  }
  document.addEventListener('visibilitychange', () => {
    if (on) document.hidden ? ctx.suspend() : ctx.resume().catch(stop)
  })
  document.getElementById('work').addEventListener('click', event => {
    if (on && event.target.closest('a')) stop()
  })
})()
