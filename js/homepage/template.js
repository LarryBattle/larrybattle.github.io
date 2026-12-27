// Vue markup for the cover, comic reader and game controls.
export default /* HTML */ ` <div
  class="game"
  ref="box"
  tabindex="0"
  role="application"
  aria-label="Monolith, a playable 3D comic book"
  @pointermove="point"
  @pointerdown="down"
  @contextmenu.prevent
  :class="{live:ui.screen==='play'&&!paused}"
>
  <canvas ref="cv" aria-hidden="true"></canvas>

  <div class="cover" v-if="ui.screen==='title'">
    <p class="issue"><b>No. 1</b><span>The Merge</span></p>
    <div class="mast"><p class="name">Monolith</p></div>
    <div class="blurb">
      <p>
        Fourteen services welded into one monster, and it’s walking on downtown Dallas. You have a
        paddle.
      </p>
      <div class="acts">
        <button class="go" @click="go({practice:!trained})">{{trained?'Play':'Open the comic'}}</button
        ><button v-if="trained" class="alt" @click="practice">Practice</button
        ><a class="alt" href="#about">Skip to my work</a>
      </div>
      <p class="small" v-if="!trained">
        First time? Larry shows you how to play. It takes about a minute.
      </p>
    </div>
  </div>

  <div class="comic" v-if="ui.screen==='comic'&&ui.comic" :key="ui.comic.id" @click="turn()">
    <div class="page" :class="{one:ui.comic.guided}" :style="{width:size.w+'px',height:size.h+'px'}">
      <template v-for="(p,i) in ui.comic.panels" :key="i"
        ><figure
          v-if="!ui.comic.guided||ui.comic.at===i"
          class="cell"
          :style="{...p.box,'--i':ui.comic.guided?0:i}"
        >
          <div class="art" :class="{fact:p.fact}" :style="{clipPath:p.shape}" v-art="p.art">
            <div v-if="p.fact">
              <h2>{{p.fact[0]}}</h2>
              <p>{{p.fact[1]}}</p>
            </div>
          </div>
          <span
            v-for="s in p.sfx"
            class="sfx"
            aria-hidden="true"
            :style="{left:s.x+'%',top:s.y+'%',rotate:s.r+'deg','--s':s.s}"
            >{{s.t}}</span
          >
          <p
            v-for="c in p.caps"
            class="cap"
            :style="{left:c.x+'%',top:c.y<50?c.y+'%':'auto',bottom:c.y<50?'auto':(96-c.y)/4+'%',maxWidth:(ui.comic.guided?88:c.w||80)+'%'}"
          >
            {{c.t}}
          </p>
          <p
            v-for="s in p.says"
            class="say"
            :class="s.tail[0]"
            :style="{left:s.x+'%',top:s.y<50?s.y+'%':'auto',bottom:s.y<50?'auto':'5%',maxWidth:s.w+'%','--t':s.tail[1]+'%'}"
          >
            {{s.t}}
          </p>
        </figure></template
      >
      <svg
        v-if="!ui.comic.guided"
        class="ink"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon v-for="(p,i) in ui.comic.panels" :points="p.line" :style="{'--i':i}" />
      </svg>
    </div>
    <div class="turn">
      <span v-if="ui.comic.guided">{{ui.comic.at+1}} of {{ui.comic.panels.length}}</span
      ><button v-if="ui.comic.guided" @click.stop="turn(true)">Skip</button
      ><button class="go" ref="next" @click.stop="turn()">Next</button>
    </div>
  </div>

  <template v-if="ui.screen==='play'||ui.screen==='end'">
    <div class="hud" v-show="ui.screen==='play'&&!ui.big&&!ui.coach">
      <div class="bossbar" v-if="ui.boss">
        <span>{{ui.boss.n}}</span>
        <div><i :style="{width:ui.boss.v*100+'%'}"></i></div>
      </div>
      <div class="hearts" v-if="ui.hearts" role="img" :aria-label="ui.hearts[0]+' hearts left'">
        <svg v-for="i in ui.hearts[1]" viewBox="0 0 24 22" :class="{off:i>ui.hearts[0]}">
          <path
            d="M12 21C5 15 1 11 1 6.500 1 3 3.500 1 6.500 1 9 1 11 2.500 12 4.500 13 2.500 15 1 17.500 1 20.500 1 23 3 23 6.500 23 11 19 15 12 21z"
          />
        </svg>
      </div>
      <p class="pts">{{ui.points.toLocaleString()}}</p>
    </div>

    <div class="coach" v-if="ui.coach&&ui.screen==='play'&&!ui.big" :class="ui.coach.mood">
      <div class="top"><b>{{ui.coach.t}}</b><span>Practice {{ui.coach.n}} of {{ui.coach.of}}</span></div>
      <p>{{tap(ui.coach.d)}}</p>
      <div class="bot">
        <span class="ticks" role="img" :aria-label="ui.coach.got+' of '+ui.coach.need+' done'"
          ><i v-for="i in ui.coach.need" :class="{on:i<=ui.coach.got}"
            ><svg viewBox="0 0 16 16"><path d="M3 8.500 6.500 12 13 4.500" /></svg></i></span
        ><em aria-live="polite">{{tap(ui.coach.note||'')}}</em>
      </div>
      <button @click="skipPractice">Skip practice</button>
    </div>

    <p class="combo" v-if="ui.combo>2&&ui.screen==='play'&&!ui.big&&!ui.coach" :key="ui.combo">
      <b>{{ui.combo}}</b> in a row
    </p>
    <p class="tip" v-if="ui.tip&&ui.screen==='play'">{{tap(ui.tip)}}</p>
    <button
      class="meter"
      v-if="ui.powers.length&&ui.screen==='play'&&!ui.big"
      :class="{full:ui.meter>=1}"
      @click="power"
    >
      <i :style="{width:ui.meter*100+'%'}"></i><span>{{meterLabel}}</span>
    </button>
    <div class="pops" v-show="!ui.big">
      <span v-for="p in ui.pops" :key="p.id" :class="p.c" :style="{left:p.x+'px',top:p.y+'px'}"
        >{{p.t}}</span
      >
    </div>
    <div class="big" v-if="ui.big" :key="ui.big.k" :style="{'--c':ui.big.c}">
      <b>{{ui.big.t}}</b><span v-if="ui.big.s">{{ui.big.s}}</span>
    </div>

    <div class="end panel" v-if="ui.end">
      <h2>{{ui.end.t}}</h2>
      <p>{{ui.end.s}}</p>
      <template v-if="ui.end.win"
        ><p class="hire">Larry’s real, and he’s open to new roles in Dallas-Fort Worth.</p>
        <a class="go" :href="LINKEDIN">Message him on LinkedIn</a>
        <div class="two">
          <a href="#about">See his work</a><button @click="again">{{ui.end.b}}</button>
        </div></template
      >
      <button v-else class="go" @click="again">{{ui.end.b}}</button
      ><button class="q" @click="quit">Back to the cover</button>
    </div>
    <div class="end panel" v-if="paused&&!ui.end">
      <h2>Paused</h2>
      <ul>
        <li v-for="h in HOW"><b>{{h[0]}}.</b> {{tap(h[1])}}</li>
      </ul>
      <button class="go" @click="pause(false)">Keep playing</button>
      <div class="two">
        <button @click="practice">Practice</button><button @click="quit">Back to the cover</button>
      </div>
    </div>
    <div class="sys">
      <button @click="mute">Sound {{muted?'off':'on'}}</button
      ><button v-if="!ui.end" @click="pause()">Pause</button>
    </div>
  </template>
  <p class="debug" v-if="debug">{{debug}}</p>
</div>`;
