// Tiny runtime: renders the prototype template with the same logic class the design canvas uses.
class DCLogic {
  constructor(props) { this.props = props; this.state = {}; }
  setState(u) {
    const n = typeof u === 'function' ? u(this.state) : u;
    this.state = Object.assign({}, this.state, n);
    if (this === TA.comp) TA.schedule();
  }
}

class Component extends DCLogic {
  state = {
    screen: 'onboard', step: 0, name: '', code: '', goalFor: 'Rent', goalAmt: 1000,
    share: true, research: true, blockOn: true, premium: false,
    days: 12, streak: 12, best: 12, claimed: false, drillDone: false, krakenDone: false,
    dabloons: 120, shot: 21, parts: 1, urgesBeaten: 1, crewReplies: 1,
    enc: null, lastWin: null, lastRewards: [], lastTitle: '', lastLine: '', chestPhase: 'closed', chestTier: 'wood',
    stPhase: 'idle', stMs: 0, stCycles: 0, holding: false, stHint: '',
    steps: 0, walking: false,
    whaleMsg: null, whaleState: 'pick', waitMs: 0,
    bKind: 'pirates', bE: 45, bEmax: 45, bP: 40, bPmax: 40, bTurn: 0, bRound: 0,
    bDodge: false, bInk: false, bFirst: true, bLog: '', bPhase: 'fight', bMs: 0, bSignaled: false,
    planWhen: null, planDo: null,
    up: { bow: 2, nest: 1, cannons: 3, sails: 3, quarters: 2, hull: 2, rudder: 2 },
    part: null, lootOn: false,
    skin: { sail: 'ember', hull: 'oak', flag: 'jolly' },
    owned: ['s:canvas', 's:ember', 'h:oak', 'f:jolly'],
    bank: 'linked', bankMs: 0, bankFrom: 'settings',
    crew1: false, crew2: false, crewNote: '“Proud of you. 12 days!”',
    confirmDelete: false, toast: ''
  };

  stats(up) {
    const u = up || this.state.up;
    return {
      pmax: 20 + 10 * u.hull, volley: 4 + 2 * u.cannons, signal: 6 + 4 * u.bow,
      counter: 2 * (u.rudder - 1), perDrill: 2 + u.sails,
      boardAt: Math.min(0.7, 0.3 + 0.1 * u.quarters), nest: 2 * (u.nest - 1)
    };
  }

  isKraken(n) { return n % 7 === 0 || n === 30; }

  week(s) {
    const wd = s.days < 1 ? 0 : s.days - 7 * Math.floor((s.days - 1) / 7);
    const banked = s.bank === 'linked';
    const clean = wd * 5, bank = banked ? wd * 3 : 0, urges = s.urgesBeaten * 6, crew = s.crewReplies * 4, shield = s.blockOn ? wd * 2 : 0;
    return { wd, clean, bank, urges, crew, shield, total: clean + bank + urges + crew + shield };
  }

  chestFor(type, s) {
    const banked = s.bank === 'linked';
    let r;
    if (type === 'claim') {
      const n = s.days + 1;
      r = { tier: 'wood', title: 'BETTING-FREE DAY!', line: 'Day ' + n + ' on course. Your ship sails to stop ' + n + '.' + (this.isKraken(n) ? ' The Kraken waits there.' : ''), dab: 10, shot: 0, parts: 0, bonus: banked ? 10 : 0, bonusName: 'bank-checked ×2' };
    } else if (type === 'urge') {
      r = { tier: 'wood', title: 'URGE BEATEN!', line: 'You rode it out. That is the exact skill that beats gambling.', dab: 15, shot: 0, parts: 0, bonus: 0 };
    } else if (s.days >= 30) {
      r = { tier: 'legend', title: 'DAY 30 REWARD!', line: 'Thirty betting-free days. Slips never reset this count.', dab: 200, shot: 30, parts: 1, bonus: banked ? 25 : 0, bonusName: 'bank bonus' };
    } else {
      r = { tier: 'gold', title: 'KRAKEN DOWN!', line: 'Plan locked in: ' + (s.planWhen || 'game night') + ', ' + (s.planDo || 'shields up').toLowerCase() + '. Your crew can see it.', dab: 60, shot: 10, parts: 1, bonus: banked ? 25 : 0, bonusName: 'bank bonus' };
    }
    const x = r.tier === 'legend' ? '×' : '+';
    r.rewards = [];
    if (r.shot) r.rewards.push({ kind: 'shot', label: x + r.shot, name: 'cannon shot' });
    if (r.dab) r.rewards.push({ kind: 'coin', label: x + r.dab, name: 'dabloons' });
    if (r.parts) r.rewards.push({ kind: 'part', label: x + r.parts, name: 'upgrade part' });
    if (r.bonus) r.rewards.push({ kind: 'bank', label: '+' + r.bonus, name: r.bonusName });
    return r;
  }

  battleInit(kind, s, hp) {
    const st = this.stats(s.up);
    let emax = hp || 45, e = emax, phase = 'fight';
    if (kind === 'kraken') { emax = 120; e = Math.max(30, 120 - this.week(s).total); phase = 'intro'; }
    if (kind === 'duel') { emax = 30; e = 30; }
    return { bKind: kind, bE: e, bEmax: emax, bP: st.pmax, bPmax: st.pmax, bTurn: 0, bRound: 0, bDodge: false, bInk: false, bFirst: true, bLog: '', bPhase: phase, bMs: 0, bSignaled: false };
  }

  componentDidMount() {
    const D = { screen: 'main', name: 'Dan' };
    const presets = {
      Onboarding: { bank: 'off' },
      Code: { screen: 'onboard', step: 1, name: 'Dan', code: 'TA-2048', bank: 'off' },
      Goal: { screen: 'onboard', step: 2, name: 'Dan', bank: 'off' },
      Consent: { screen: 'onboard', step: 3, name: 'Dan', bank: 'off' },
      Block: { screen: 'onboard', step: 4, name: 'Dan', bank: 'off' },
      BankOnboard: { screen: 'onboard', step: 5, name: 'Dan', bank: 'off' },
      Main: D,
      MainSelf: Object.assign({}, D, { bank: 'off' }),
      MainDrill: Object.assign({}, D, { days: 13, streak: 13, best: 13, claimed: true, dabloons: 140 }),
      MainKraken: Object.assign({}, D, { days: 14, streak: 14, best: 14, claimed: true, dabloons: 160 }),
      MainDone: Object.assign({}, D, { days: 13, streak: 13, best: 13, claimed: true, drillDone: true, dabloons: 140, shot: 26 }),
      Loot: Object.assign({}, D, { lootOn: true }),
      Storm: { screen: 'storm', enc: 'hurricane', days: 13, claimed: true, stPhase: 'in', stMs: 2600, holding: true, stCycles: 1 },
      Island: { screen: 'island', enc: 'island', days: 14, claimed: true, steps: 620, walking: true },
      Whale: { screen: 'whale', enc: 'whale', days: 15, claimed: true, crew1: true, whaleMsg: 'Rough day', whaleState: 'reply' },
      UrgeStart: { screen: 'urgeStart', crew1: true },
      UrgeCalm: { screen: 'storm', urgeBreath: true, days: 13, claimed: true, stPhase: 'in', stMs: 2600, holding: true, stCycles: 1 },
      UrgeBattle: { screen: 'battle', battle: 'pirates', crew1: true, over: { bEmax: 60, bE: 44, bP: 34, bTurn: 1, shot: 20, bFirst: false, bLog: 'Three slow breaths: the volley hits for 10! “Just one bet” hits your resolve for 6.' } },
      UrgeBreath: { screen: 'battle', battle: 'pirates', crew1: true, over: { bEmax: 60, bE: 60, bPhase: 'breath', bMs: 1800 } },
      UrgeSignal: { screen: 'battle', battle: 'pirates', crew1: true, over: { bEmax: 60, bE: 44, bP: 34, bTurn: 1, shot: 20, bFirst: false, bPhase: 'signal', bMs: 1700, bSignaled: true } },
      UrgeBoard: { screen: 'battle', battle: 'pirates', crew1: true, over: { bEmax: 60, bE: 12, bP: 28, bTurn: 3, bRound: 1, shot: 19, bFirst: false, bSignaled: true, bPhase: 'board', bLog: 'The urge is weak. Answer the thought!' } },
      KrakenIntro: { screen: 'battle', battle: 'kraken', days: 14, claimed: true },
      KrakenBattle: { screen: 'battle', battle: 'kraken', days: 14, claimed: true, over: { bPhase: 'fight', bE: 30, bP: 32, bTurn: 2, bInk: true, shot: 20, bFirst: false, bLog: 'The Kraken sprays ink: your next volley is halved.' } },
      KrakenFinal: { screen: 'battle', battle: 'kraken', days: 14, claimed: true, planWhen: 'Game night', over: { bPhase: 'final', bE: 18, bP: 20, bTurn: 4, shot: 18, bFirst: false, bLog: 'The Kraken is weak. Land the final blow!' } },
      Chest: { chest: 'claim' },
      ChestOpen: { chest: 'claim', chestPhase: 'open' },
      UrgeChest: { chest: 'urge', chestPhase: 'open' },
      BossChest: { chest: 'kraken', days: 14, claimed: true, planWhen: 'Game night', planDo: 'Watch with my crew', chestPhase: 'open' },
      Day30: { chest: 'kraken', days: 30, streak: 21, best: 21, claimed: true, dabloons: 545, chestPhase: 'open' },
      Help: { screen: 'help', crew1: true },
      Relapse: { screen: 'relapse', claimed: true, streak: 0, best: 12 },
      Ship: { screen: 'ship' },
      ShipCannons: { screen: 'ship', part: 'cannons' },
      ShipSails: { screen: 'ship', part: 'sails', owned: ['s:canvas', 's:ember', 's:coral', 'h:oak', 'h:teal', 'f:jolly', 'f:wheel'], skin: { sail: 'coral', hull: 'teal', flag: 'wheel' } },
      Bank: { screen: 'bank', bank: 'off', bankFrom: 'settings' },
      BankLinked: { screen: 'bank', bankFrom: 'settings' },
      Crew: { screen: 'crew', crew1: true },
      Duel: { screen: 'battle', battle: 'duel', crew1: true, over: { bE: 20, bP: 40, bTurn: 1, bFirst: false, bDodge: true, bLog: 'Shields up! You’ll block the next hit.' } },
      Settings: { screen: 'settings' }
    };
    const p = presets[this.props.start ?? 'Onboarding'];
    if (p) {
      const q = Object.assign({}, p);
      if (q.battle) {
        const merged = Object.assign({}, this.state, q);
        Object.assign(q, this.battleInit(q.battle, merged), q.over || {});
        delete q.battle; delete q.over;
      }
      if (q.chest) {
        const merged = Object.assign({}, this.state, q);
        const r = this.chestFor(q.chest, merged);
        Object.assign(q, { screen: 'victory', lastWin: q.chest, lastTitle: r.title, lastLine: r.line, lastRewards: r.rewards, chestTier: r.tier, chestPhase: q.chestPhase || 'closed' });
        if (q.chest === 'claim') Object.assign(q, { days: merged.days + 1, streak: merged.streak + 1, best: Math.max(merged.best, merged.streak + 1), claimed: true });
        if (q.chest === 'kraken') q.krakenDone = true;
        delete q.chest;
      }
      this.setState(q);
    }
    this.tick = setInterval(() => this.onTick(), 100);
  }

  componentWillUnmount() {
    clearInterval(this.tick);
    clearTimeout(this.toastTimer);
    clearTimeout(this.chestTimer);
  }

  onTick() {
    const s = this.state;
    if (s.screen === 'storm') {
      if (s.stPhase === 'in' && s.holding) {
        const ms = s.stMs + 100;
        this.setState(ms >= 4000 ? { stMs: 4000, stPhase: 'ready' } : { stMs: ms });
      } else if (s.stPhase === 'out') {
        const ms = s.stMs - 100;
        if (ms <= 0) {
          const c = s.stCycles + 1;
          if (c >= 3) { this.setState({ stMs: 0, stPhase: 'idle', stCycles: 3 }); if (s.urgeBreath) this.breatheOutUrge(); else this.finishDrill('hurricane'); }
          else this.setState({ stMs: 0, stPhase: 'idle', stCycles: c, stHint: 'Calmer seas. Hold again.' });
        } else this.setState({ stMs: ms });
      }
    } else if (s.screen === 'island' && s.walking) {
      const st = Math.min(1000, s.steps + 40);
      this.setState({ steps: st });
      if (st >= 1000) { this.setState({ walking: false }); this.finishDrill('island'); }
    } else if (s.screen === 'whale' && s.whaleState === 'wait') {
      const w = s.waitMs + 100;
      this.setState(w >= 2500 ? { whaleState: 'reply', waitMs: 0 } : { waitMs: w });
    } else if (s.screen === 'bank' && s.bank === 'linking') {
      const b = s.bankMs + 100;
      if (b >= 1600) { this.setState({ bank: 'linked', bankMs: 0 }); this.flash('Bank linked, read-only'); }
      else this.setState({ bankMs: b });
    } else if (s.screen === 'battle' && (s.bPhase === 'breath' || s.bPhase === 'signal')) {
      const ms = s.bMs + 100;
      if (s.bPhase === 'breath' && ms >= 6000) this.resolveVolley();
      else if (s.bPhase === 'signal' && ms >= 2600) this.resolveSignal();
      else this.setState({ bMs: ms });
    }
  }

  go(screen) {
    this.setState({ screen, confirmDelete: false, part: null, lootOn: false });
  }

  flash(msg) {
    clearTimeout(this.toastTimer);
    this.setState({ toast: msg });
    this.toastTimer = setTimeout(() => this.setState({ toast: '' }), 2200);
  }

  showChest(r, type) {
    clearTimeout(this.chestTimer);
    this.go('victory');
    this.setState({ lastWin: type, lastTitle: r.title, lastLine: r.line, lastRewards: r.rewards, chestTier: r.tier, chestPhase: 'closed' });
  }

  claim(clean) {
    const s = this.state;
    if (!clean) { this.setState({ claimed: true, streak: 0 }); this.go('relapse'); return; }
    const r = this.chestFor('claim', s);
    this.showChest(r, 'claim');
    this.setState({
      claimed: true, drillDone: false, krakenDone: false, days: s.days + 1, streak: s.streak + 1, best: Math.max(s.best, s.streak + 1),
      dabloons: s.dabloons + r.dab + r.bonus
    });
  }

  finishDrill(type) {
    const s = this.state;
    const st = this.stats();
    this.go('main');
    this.setState({ drillDone: true, shot: Math.min(60, s.shot + st.perDrill), crewReplies: type === 'whale' ? s.crewReplies + 1 : s.crewReplies });
    this.flash('Drill done: +' + st.perDrill + ' cannon shot loaded');
  }

  breatheOutUrge() {
    const s = this.state;
    const r = this.chestFor('urge', s);
    r.line = 'Three slow breaths and the wave passed. That is the exact skill that beats gambling.';
    this.showChest(r, 'urge');
    this.setState({ urgeBreath: false, dabloons: s.dabloons + r.dab + r.bonus, urgesBeaten: s.urgesBeaten + 1 });
  }

  winBattle() {
    const s = this.state;
    if (s.bKind === 'duel') { this.go('crew'); this.flash('Duel won! Just bragging rights.'); return; }
    const r = this.chestFor(s.bKind === 'pirates' ? 'urge' : 'kraken', s);
    this.showChest(r, s.bKind === 'pirates' ? 'urge' : 'kraken');
    this.setState({
      dabloons: s.dabloons + r.dab + r.bonus, shot: Math.min(60, s.shot + r.shot), parts: s.parts + r.parts,
      urgesBeaten: s.bKind === 'pirates' ? s.urgesBeaten + 1 : s.urgesBeaten,
      krakenDone: s.bKind === 'kraken' ? true : s.krakenDone
    });
  }

  enemyTurn(n) {
    const s = this.state;
    const st = this.stats();
    const MOVES = {
      pirates: [{ n: '“Just one bet”', d: 6 }, { n: '“You’re due a win”', d: 6 }, { n: 'fade', fade: 5 }],
      kraken: [{ n: 'Tentacle slam', d: 8 }, { n: 'Ink cloud', ink: true }, { n: 'Tentacle slam', d: 8 }, { n: 'Crush', d: 12 }],
      duel: [{ n: 'Volley', d: 5 }, { n: 'Volley', d: 5 }, { n: 'Maneuver', d: 0 }]
    };
    const m = MOVES[s.bKind][s.bTurn % MOVES[s.bKind].length];
    let { e, p, log, ink, dodge } = n;
    if (e <= 0) return n;
    if (m.fade) {
      e -= m.fade; log += ' The urge crests and fades on its own: −' + m.fade + '.';
    } else if (dodge && m.d > 0) {
      log += ' Shields blocked ' + m.n + '!' + (st.counter ? ' Counter for ' + st.counter + '.' : '');
      e -= st.counter;
    } else if (m.ink) {
      ink = true; log += ' Ink cloud: your next volley is halved.';
    } else if (m.d === 0) {
      log += ' They slip out of range.';
    } else {
      p -= m.d; log += ' ' + m.n + ' hits your ' + (s.bKind === 'pirates' ? 'resolve' : 'hull') + ' for ' + m.d + '.';
    }
    return { e, p, log, ink, dodge: false, turn: s.bTurn + 1 };
  }

  finishBattle(n) {
    const s = this.state;
    const upd = { bE: Math.max(0, n.e), bP: Math.max(0, n.p), bLog: n.log.trim(), bInk: n.ink, bDodge: n.dodge || false, bTurn: n.turn ?? s.bTurn, shot: n.shot ?? s.shot, bFirst: n.first ?? s.bFirst, bRound: n.round ?? s.bRound, bPhase: 'fight', bMs: 0 };
    if (n.e <= 0) { this.setState(upd); this.winBattle(); return; }
    if (n.p <= 0) { upd.bPhase = 'lost'; upd.bP = 0; }
    this.setState(upd);
  }

  resolveVolley() {
    const s = this.state;
    const st = this.stats();
    let d = st.volley + (s.bFirst ? st.nest : 0);
    let log = 'Three slow breaths: the volley hits for ' + d + '!';
    if (s.bInk) { d = Math.floor(d / 2); log = 'Through the ink, the volley hits for ' + d + '.'; }
    const n = this.enemyTurn({ e: s.bE - d, p: s.bP, log, ink: false, dodge: false });
    this.finishBattle(Object.assign(n, { shot: s.shot - 1, first: false }));
  }

  resolveSignal() {
    const s = this.state;
    const st = this.stats();
    const who = s.crew1 ? 'Mom' : 'A Harbor sailor';
    this.setState({ crewReplies: s.crewReplies + 1 });
    const n = this.enemyTurn({ e: s.bE - st.signal, p: s.bP, log: who + ' answered! Reinforcements hit for ' + st.signal + '.', ink: s.bInk, dodge: false });
    this.finishBattle(n);
  }

  act(a) {
    const s = this.state;
    const st = this.stats();
    if (s.bPhase !== 'fight') return;
    if (a === 'help') {
      if (s.bKind === 'pirates') { this.go('help'); return; }
      this.go(s.bKind === 'duel' ? 'crew' : 'main');
      this.flash(s.bKind === 'duel' ? 'Duel ended. No stakes.' : 'Retreated safely. The Kraken waits.');
      return;
    }
    if (a === 'volley') {
      if (s.shot < 1) { this.setState({ bLog: 'Out of cannon shot. Daily drills load more; your other moves still work.' }); return; }
      this.setState({ bPhase: 'breath', bMs: 0 });
      return;
    }
    if (a === 'signal') {
      if (s.bSignaled || s.bKind === 'duel') return;
      this.setState({ bPhase: 'signal', bMs: 0, bSignaled: true });
      return;
    }
    if (a === 'shields') {
      const log = 'Shields up!' + (s.bKind === 'pirates' ? ' Betting apps paused for 30 minutes.' : '');
      this.finishBattle(this.enemyTurn({ e: s.bE, p: s.bP, log, ink: s.bInk, dodge: true }));
      return;
    }
    if (a === 'board') {
      if (s.bE > Math.ceil(s.bEmax * (s.bKind === 'kraken' ? 0.2 : st.boardAt))) return;
      if (s.bKind === 'pirates') { this.setState({ bPhase: 'board', bLog: 'The urge is weak. Answer the thought!' }); return; }
      if (s.bKind === 'kraken') { this.setState({ bPhase: 'final', bLog: 'The Kraken is weak. Land the final blow!' }); return; }
      this.finishBattle({ e: 0, p: s.bP, log: 'You boarded the Sea Biscuit!', ink: false });
    }
  }

  toggle(label, on, fn) {
    return {
      label, pressed: on ? 'true' : 'false', toggle: fn,
      track: 'position: relative; width: 58px; height: 34px; flex-shrink: 0; border: 3px solid #3E2717; border-radius: 17px; padding: 0; background: ' + (on ? '#7DBB5C' : '#E2D3B1') + '; transition: background .2s',
      knob: 'position: absolute; top: 2px; left: 2px; width: 24px; height: 24px; border-radius: 50%; background: #FBF1DA; border: 2.5px solid #3E2717; box-sizing: border-box; transition: transform .2s; transform: translateX(' + (on ? 24 : 0) + 'px)'
    };
  }

  med(size, rim, core, pos) {
    const OCT = 'clip-path: polygon(29% 0, 71% 0, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0 71%, 0 29%); display: flex; align-items: center; justify-content: center';
    return {
      wrap: 'position: ' + (pos || 'absolute') + '; left: 0; top: 0; width: ' + size + 'px; height: ' + size + 'px; display: flex; filter: drop-shadow(0 4px 0 rgba(62,39,23,.45))',
      brown: 'width: 100%; height: 100%; background: #3E2717; ' + OCT,
      rim: 'width: calc(100% - 6px); height: calc(100% - 6px); background: ' + rim + '; ' + OCT,
      core: 'width: calc(100% - ' + Math.round(size * 0.24) + 'px); height: calc(100% - ' + Math.round(size * 0.24) + 'px); background: ' + core + '; ' + OCT
    };
  }

  renderVals() {
    const s = this.state;
    const st = this.stats();
    const wk = this.week(s);
    const banked = s.bank === 'linked';
    const money = (n) => '$' + n.toLocaleString('en-US');
    const BTN = 'border: 3px solid #3E2717; box-shadow: 0 4px 0 #3E2717; color: #3E2717';
    const LILITA = 'font-family: \'Lilita One\', sans-serif; ';
    const WHEEL = 'assets/wheel.png';
    const ENC = {
      island: {
        name: 'Shore leave', head: 'Shore leave drill', todo: 'Walk 1,000 steps to break the betting routine.', title: 'Shore leave!', method: 'Checked by your step sensor',
        body: 'Swap the betting slot for real ground. Walk 1,000 steps. Next time an urge hits, you’ll know a walk works.',
        img: 'assets/island.png', icon: 'assets/island-icon.png',
        alt: 'A palm tree on a small sandy island', tint: '#BFE6C9'
      },
      whale: {
        name: 'Whale signal', head: 'Whale signal drill', todo: 'Send your crew a check-in while things are calm.', title: 'Signal your crew', method: 'Checked when a person replies',
        body: 'Reaching out is easier when you’ve practiced it. The drill clears when a real person answers.',
        img: 'assets/whale.png', icon: 'assets/whale-icon.png',
        alt: 'A blue whale leaping out of the water', tint: '#BFE0EC'
      },
      hurricane: {
        name: 'Storm breathing', head: 'Storm breathing drill', todo: 'Three slow, timed breaths.', title: 'Sail through the storm', method: 'Checked by the breath timer',
        body: 'Hold to breathe in for 4 seconds, let go to breathe out. This is the breath you’ll fire as cannon volleys in an urge.',
        img: 'assets/hurricane.png', icon: 'assets/hurricane-icon.png',
        alt: 'A spinning teal storm', tint: '#BCE5E2'
      },
      urgeBreath: {
        name: 'Urge breathing', head: 'Breathe through the urge', todo: 'Three slow, timed breaths.', title: 'Let the wave pass', method: 'Checked by the breath timer',
        body: 'Strong urges peak and fade within minutes. Hold to breathe in for 4 seconds, let go to breathe out. Watch the urge sail off with each breath.',
        img: 'assets/pirates.png', icon: 'assets/pirates-icon.png',
        alt: 'A pirate ship with a skull and crossbones sail', tint: '#CFEFF0'
      },
      pirates: { img: 'assets/pirates.png', icon: 'assets/pirates-icon.png', alt: 'A pirate ship with a skull and crossbones sail' },
      kraken: { img: 'assets/kraken.png', icon: 'assets/kraken-icon.png', alt: 'A purple kraken rising from the waves' }
    };
    const drillFor = (n) => ['island', 'whale', 'hurricane'][n % 3];
    const SAILS = [['canvas', 'Canvas', '#FBF1DA', 0], ['ember', 'Ember', '#F6C94C', 40], ['coral', 'Coral', '#DD5A3E', 60], ['tide', 'Tide', '#5CB4B7', 80], ['night', 'Night', '#3A3340', 120, true], ['royal', 'Royal', '#8E5BC4', 150, true], ['mint', 'Mint', '#A8D17F', 60], ['rose', 'Rose', '#F2A7B8', 80]];
    const HULLS = [['oak', 'Oak', '#A8693D', 0], ['walnut', 'Walnut', '#6B4429', 50], ['teal', 'Teal', '#3F8E95', 90], ['gold', 'Gilded', '#D9A52E', 140, true]];
    const FLAGS = [['jolly', 'Jolly', '#3E2717', 0], ['wheel', 'Wheel', '#F6C94C', 30], ['coral', 'Coral', '#DD5A3E', 30], ['sea', 'Sea', '#5CB4B7', 30]];
    const pick = (list, id) => (list.find((x) => x[0] === id) || list[0])[2];
    const sail = pick(SAILS, s.skin.sail), hullC = pick(HULLS, s.skin.hull), flagC = pick(FLAGS, s.skin.flag);
    const TIER = { wood: ['#A8693D', '#F6C94C'], gold: ['#F6C94C', '#A8693D'], legend: ['#8E5BC4', '#F6C94C'] };

    const sea = 'position: relative; width: 394px; height: 848px; border-radius: 47px; overflow: hidden; ';
    const bgFor = {
      onboard: 'background: linear-gradient(180deg, #8FD5D0 0%, #6FC3C3 55%, #F3E2B8 100%)',
      main: 'background: linear-gradient(180deg, #9ADAD5 0%, #6FC3C3 60%, #5CB4B7 100%)',
      urgeStart: 'background: linear-gradient(180deg, #4E9FA8 0%, #2F7D85 100%)',
      battle: s.bKind === 'kraken' ? 'background: linear-gradient(180deg, #4D6FA3 0%, #2F5A86 100%)' : 'background: linear-gradient(180deg, #7CC3C9 0%, #4E9FA8 100%)',
      help: 'background: #F3E2B8', settings: 'background: #F3E2B8', bank: 'background: #F3E2B8',
      ship: 'background: radial-gradient(circle at 50% 45%, #FBF1DA 0%, #F3E2B8 70%, #E9D3A0 100%)'
    };
    const screenBg = sea + (bgFor[s.screen] || 'background: linear-gradient(180deg, #9ADAD5 0%, #6FC3C3 70%, #5CB4B7 100%)');

    // onboarding
    const stepDots = [0, 1, 2, 3, 4, 5].map((i) => ({
      st: 'height: 12px; border-radius: 6px; border: 2.5px solid #3E2717; transition: all .3s; width: ' + (i === s.step ? 34 : 12) + 'px; background: ' + (i <= s.step ? '#F6C94C' : '#FBF1DA')
    }));
    const goalChips = ['Rent', 'Family', 'Debt', 'Savings'].map((g) => {
      const on = s.goalFor === g;
      return {
        label: g, pressed: on ? 'true' : 'false',
        pick: () => this.setState({ goalFor: g }),
        st: 'height: 56px; border-radius: 16px; font-size: 17px; font-weight: 800; ' + BTN + '; background: ' + (on ? '#F6C94C' : '#ffffff')
      };
    });
    const finish = (bank) => {
      this.setState({ screen: 'main', bank, premium: s.code.trim().length > 0, name: s.name.trim() || 'Sailor', lootOn: true });
      if (bank === 'linked') this.flash('Bank linked, read-only');
    };

    // voyage map
    const target = s.days + 1;
    const krakenToday = s.claimed && this.isKraken(s.days) && !s.krakenDone;
    const drillKey = drillFor(s.days);
    const openKraken = () => { this.setState(Object.assign({ planWhen: null, planDo: null }, this.battleInit('kraken', s))); this.go('battle'); };
    const openDrill = () => {
      this.setState({
        enc: drillKey, urgeBreath: false, stPhase: 'idle', stMs: 0, stCycles: 0, holding: false, stHint: '',
        steps: 0, walking: false, whaleMsg: null, whaleState: 'pick', waitMs: 0
      });
      this.go({ island: 'island', whale: 'whale', hurricane: 'storm' }[drillKey]);
    };
    const RIM = { day: '#A8D17F', boss: '#F6C94C' };
    const start = Math.min(Math.max(1, s.days - 1), 26);
    const OFFS = [0, 64, 96, 64, 0, -64, -96, -64];
    const stops = [];
    const done = [];
    const ahead = [];
    for (let k = 0; k < 5; k++) {
      const n = start + k;
      const x = 197 + OFFS[n % 8];
      const y = 30 + k * 58;
      const isShip = n === s.days;
      const isDone = n <= s.days;
      const isNext = n === target;
      const boss = this.isKraken(n);
      if (isDone) done.push(x + ',' + y);
      if (n >= s.days) ahead.push(x + ',' + y);
      const size = isShip || isNext ? 60 : boss ? 54 : 44;
      const core = isDone ? (boss && !(isShip && krakenToday) ? '#B8862E' : '#5E8F45') : isNext ? '#FBF1DA' : '#8A5A3B';
      const iw = Math.round(size * 1.75);
      const ih = Math.round(size * 0.62);
      const top = isDone ? '#A8D17F' : '#F6E6BC';
      const side = isDone ? '#6E9E4C' : '#D3B47A';
      const HEX = 'clip-path: polygon(22% 0, 78% 0, 100% 50%, 78% 100%, 22% 100%, 0 50%)';
      const iconPx = Math.round(size * 0.62);
      const showIcon = boss && !(isDone && !(isShip && krakenToday));
      stops.push({
        st: 'position: absolute; left: ' + (x - size / 2) + 'px; top: ' + (y - size / 2) + 'px; width: ' + size + 'px; height: ' + size + 'px; padding: 0; border: 0; background: transparent',
        isleSide: 'position: absolute; left: 50%; transform: translateX(-50%); top: ' + Math.round(size * 0.5 + 6) + 'px; width: ' + iw + 'px; height: ' + ih + 'px; background: ' + side + '; ' + HEX,
        isleTop: 'position: absolute; left: 50%; transform: translateX(-50%); top: ' + Math.round(size * 0.5) + 'px; width: ' + iw + 'px; height: ' + ih + 'px; background: ' + top + '; ' + HEX,
        m: this.med(size, boss ? RIM.boss : RIM.day, core),
        showShip: isShip, showIcon, showCheck: isDone && !showIcon, showNum: !isDone && !showIcon,
        num: String(n),
        numSt: LILITA + 'font-size: ' + (isNext ? 24 : 18) + 'px; color: ' + (isNext ? '#3E2717' : '#FBF1DA'),
        icon: ENC.kraken.icon,
        iconSt: 'width: ' + iconPx + 'px; height: ' + iconPx + 'px; object-fit: contain',
        aria: 'Stop ' + n + (boss ? ', weekly Kraken' : '') + (isShip ? ', your ship is here' : isDone ? ', reached' : isNext ? ', next betting-free day' : ''),
        act: () => this.flash(isShip ? 'Your ship: stop ' + n : isDone ? 'Stop ' + n + ' reached' : 'Stop ' + n + ': ' + (boss ? 'Kraken + big chest' : 'one more betting-free day'))
      });
    }
    const legend = [['day', 'Betting-free day'], ['boss', 'Weekly Kraken']].map(([k, label]) => ({
      label, dot: 'width: 14px; height: 14px; flex-shrink: 0; border-radius: 50%; background: ' + RIM[k] + '; border: 2.5px solid #3E2717; box-sizing: border-box'
    }));

    // streak card
    const wStart = 7 * Math.floor(Math.max(0, (s.claimed ? s.days : target) - 1) / 7) + 1;
    const weekDays = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const n = wStart + i;
      const got = n <= s.days;
      const next = n === target && !s.claimed;
      const boss = this.isKraken(n);
      return {
        mark: got ? '✓' : String(n),
        st: 'flex: 1; height: 30px; border-radius: 10px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; ' + LILITA + 'font-size: 15px; border: 2.5px ' + (next ? 'dashed' : 'solid') + ' #3E2717; color: ' + (got ? '#ffffff' : '#3E2717') + '; background: ' + (got ? '#7DBB5C' : boss ? '#F6C94C' : '#ffffff')
      };
    });

    // today card
    const PILL = 'display: flex; align-items: center; gap: 3px; height: 28px; padding: 0 6px; border-radius: 14px; border: 2.5px solid #3E2717; ' + LILITA + 'font-size: 15px; color: #3E2717; white-space: nowrap; background: ';
    const pill = (kind, label) => ({ coin: kind === 'coin', shot: kind === 'shot', part: kind === 'part', bank: kind === 'bank', label, st: PILL + (kind === 'bank' ? '#D6F0EF' : '#ffffff') });
    const pillsOf = (r) => r.rewards.map((x) => pill(x.kind, x.label));
    const BIG = 'flex: 1; height: 48px; border-radius: 16px; ' + LILITA + 'font-size: 19px; ' + BTN + '; background: ';
    const claimChest = this.chestFor('claim', s);
    let today;
    if (!s.claimed) {
      today = banked ? {
        kicker: 'GOOD MORNING · BANK CHECKED', title: 'No betting yesterday ✓',
        desc: 'Your bank check found no betting payments. Sail to stop ' + target + '.',
        icon: WHEEL, rim: RIM.day, stripLabel: 'CHEST', pills: pillsOf(claimChest),
        btns: [{ label: 'Sail on and open chest', st: BIG + '#F6C94C', go: () => this.claim(true) }]
      } : {
        kicker: 'GOOD MORNING · CHECK IN', title: 'Was yesterday betting-free?',
        desc: 'Your word counts. A bank check doubles the dabloons and proves it for you.',
        icon: WHEEL, rim: RIM.day, stripLabel: 'CHEST', pills: pillsOf(claimChest),
        btns: [{ label: 'I slipped', st: BIG + '#FBF1DA; flex: .7', go: () => this.claim(false) }, { label: 'Yes, sail on', st: BIG + '#F6C94C', go: () => this.claim(true) }]
      };
    } else if (krakenToday) {
      const kc = this.chestFor('kraken', s);
      today = {
        kicker: 'STOP ' + s.days + ' · WEEKLY KRAKEN', title: s.days >= 30 ? 'The Day 30 Kraken' : 'The Kraken',
        desc: 'Your week already hit it for ' + wk.total + '. Finish it, then plan next week.',
        icon: ENC.kraken.icon, rim: RIM.boss, stripLabel: 'CHEST', pills: pillsOf(kc),
        btns: [{ label: 'Face the Kraken', st: BIG + '#DD5A3E; color: #ffffff', go: openKraken }]
      };
    } else if (!s.drillDone) {
      today = {
        kicker: 'TODAY’S DRILL · OPTIONAL · 2 MIN', title: ENC[drillKey].head,
        desc: ENC[drillKey].todo + ' Practice it calm, use it in your next urge.',
        icon: ENC[drillKey].icon, rim: '#BFE0EC', stripLabel: 'LOADS', pills: [pill('shot', '+' + st.perDrill)],
        btns: [{ label: 'Start drill', st: BIG + '#F6C94C', go: openDrill }]
      };
    } else {
      today = {
        kicker: 'ALL SET FOR TODAY', title: 'Hold the course tonight',
        desc: 'Wake up betting-free to reach stop ' + target + ' and protect your ' + s.goalFor.toLowerCase() + '. Urge? Hit the red button.',
        icon: WHEEL, rim: RIM.day, stripLabel: 'TOMORROW', pills: pillsOf(claimChest),
        btns: [{ label: 'Next check-in tomorrow', st: BIG + '#E2D3B1; box-shadow: none', go: () => this.flash('See you tomorrow morning') }]
      };
    }

    // loot guide
    const lootRows = [
      { coin: true, shot: false, part: false, name: 'Dabloons', have: String(s.dabloons), earn: 'Every betting-free day (double when your bank checks it) and every urge you beat.', use: 'Ship upgrades and colors.' },
      { coin: false, shot: true, part: false, name: 'Cannon shot', have: String(s.shot), earn: 'Daily 2-minute drills: practice a coping skill while you’re calm.', use: 'Breathing volleys when an urge attacks.' },
      { coin: false, shot: false, part: true, name: 'Upgrade parts', have: String(s.parts), earn: 'The weekly Kraken chest.', use: 'One free ship upgrade.' }
    ];

    // drills
    const encKey = s.screen === 'storm' && s.urgeBreath ? 'urgeBreath' : s.enc && ENC[s.enc] && ENC[s.enc].head ? s.enc : drillKey;
    const enc = ENC[encKey];
    const isChallenge = ['storm', 'island', 'whale'].indexOf(s.screen) >= 0;
    const heroSt = 'position: relative; height: 178px; flex-shrink: 0; border-radius: 24px; background: ' + enc.tint + '; border: 3px solid #3E2717; box-shadow: 0 5px 0 #3E2717; display: flex; align-items: center; justify-content: center; overflow: hidden';
    const heroImgSt = 'max-width: 280px; max-height: ' + (s.screen === 'storm' ? Math.round(150 - s.stCycles * 30) : 150) + 'px; object-fit: contain; transition: max-height .6s';
    const ringPct = Math.round(s.stMs / 40);
    const stormPrompt = s.stPhase === 'in' ? 'Breathe in…' : s.stPhase === 'ready' ? 'Let go, breathe out' : s.stPhase === 'out' ? 'Breathe out…' : 'Hold to breathe in';
    const holdRingSt = 'width: 176px; height: 176px; border-radius: 50%; border: 3px solid #3E2717; box-shadow: 0 5px 0 #3E2717; padding: 0; display: flex; align-items: center; justify-content: center; touch-action: none; user-select: none; background: conic-gradient(' + (s.stPhase === 'out' ? '#5CB4B7' : '#F6C94C') + ' ' + ringPct + '%, #E2D3B1 0)';
    const stepRingSt = 'width: 82px; height: 82px; flex-shrink: 0; border-radius: 50%; border: 3px solid #3E2717; display: flex; align-items: center; justify-content: center; background: conic-gradient(#7DBB5C ' + Math.round(s.steps / 10) + '%, #E2D3B1 0)';
    const whaleChips = ['Just checking in', 'Rough day', 'Proud of today', 'Can we talk?'].map((c) => {
      const on = s.whaleMsg === c;
      return {
        label: c, pressed: on ? 'true' : 'false',
        pick: () => this.setState({ whaleMsg: c }),
        st: 'min-height: 46px; padding: 6px 10px; border-radius: 14px; font-size: 14px; font-weight: 800; ' + BTN + '; background: ' + (on ? '#5CB4B7' : '#ffffff')
      };
    });
    const who = s.crew1 ? 'Mom' : 'A sailor from the Harbor';
    const reply = s.crew1
      ? (s.whaleMsg === 'Rough day' ? 'Mom: I’m here. Call me after work?' : s.whaleMsg === 'Can we talk?' ? 'Mom: Always. Calling you at 7.' : 'Mom: Proud of you, Dan.')
      : 'Harbor sailor: Same waters here. You’ve got this.';

    // battle
    const THOUGHTS = [
      { say: '“You’re due for a win.”', replies: ['Next one’s mine', 'Every bet starts from zero', 'Just one small bet'], hit: 1 },
      { say: '“Win it all back tonight.”', replies: ['Chasing losses only digs deeper', 'Double it to catch up', 'One more try'], hit: 0 },
      { say: '“It’s just a bit of fun.”', replies: ['Everyone bets on the game', 'It’s only $10', 'Fun shouldn’t cost my rent'], hit: 2 }
    ];
    const th = THOUGHTS[s.bRound % 3];
    const BOSS = {
      pirates: { name: 'The urge', title: 'URGE PIRATES', img: ENC.pirates.img, alt: ENC.pirates.alt, imgSt: 'position: absolute; right: 8px; top: 96px; width: 170px; height: 150px; object-fit: contain' },
      kraken: { name: 'Kraken', title: s.days >= 30 ? 'DAY 30 KRAKEN' : 'WEEKLY KRAKEN · STOP ' + s.days, img: ENC.kraken.img, alt: ENC.kraken.alt, imgSt: 'position: absolute; right: 0; top: 84px; width: 220px; height: 190px; object-fit: contain' },
      duel: { name: 'Sea Biscuit', title: 'FRIENDLY DUEL', img: '', alt: '', imgSt: '' }
    };
    const B = BOSS[s.bKind];
    const MOVES = {
      pirates: [['“Just one bet”', 6], ['“You’re due a win”', 6], ['It fades on its own', -5]],
      kraken: [['Tentacle slam', 8], ['Ink cloud', 0], ['Tentacle slam', 8], ['Crush', 12]],
      duel: [['Volley', 5], ['Volley', 5], ['Maneuver', 0]]
    };
    const nm = MOVES[s.bKind][s.bTurn % MOVES[s.bKind].length];
    const seg = (val, max, color) => Array.from({ length: 10 }, (_, i) => ({ st: 'width: 13px; height: 11px; border-radius: 2px; background: ' + (i < Math.ceil(val / max * 10) ? color : '#6b5444') }));
    const boardLine = Math.ceil(s.bEmax * (s.bKind === 'kraken' ? 0.2 : st.boardAt));
    const canBoard = s.bE <= boardLine;
    const volleyDmg = st.volley + (s.bFirst ? st.nest : 0);
    const ACT = (id, label, detail, ok, hot) => ({
      label, detail, disabled: ok ? 'false' : 'true',
      go: () => this.act(id),
      st: 'display: flex; align-items: center; gap: 8px; height: 46px; flex-shrink: 0; padding: 0 12px; border-radius: 14px; border: 3px solid #3E2717; text-align: left; white-space: nowrap; color: ' + (ok ? '#3E2717' : '#7A5B43') + '; background: ' + (!ok ? '#E2D3B1' : hot ? '#F6C94C' : '#ffffff') + '; box-shadow: ' + (ok ? '0 3px 0 #3E2717' : 'none')
    });
    const isDuel = s.bKind === 'duel';
    const bActions = [
      ACT('volley', 'Breathe: cannon volley', s.shot + ' shot · ' + (s.bInk ? Math.floor(volleyDmg / 2) : volleyDmg) + ' dmg', s.shot > 0),
      ACT('signal', 'Signal your crew', isDuel ? 'Not in a duel' : s.bSignaled ? 'Sent' : st.signal + ' dmg · once', !isDuel && !s.bSignaled),
      ACT('shields', 'Raise shields', 'Block next hit' + (st.counter ? ' · counter ' + st.counter : ''), true),
      ACT('board', s.bKind === 'kraken' ? 'Final blow: plan' : s.bKind === 'pirates' ? 'Answer the thought' : 'Attempt boarding', canBoard ? 'Ready!' : 'At ' + boardLine + ' or less', canBoard, canBoard),
      ACT('help', s.bKind === 'pirates' ? 'Call for help' : isDuel ? 'End the duel' : 'Retreat', s.bKind === 'pirates' ? 'Talk to a person now' : 'No penalty', true)
    ];
    const boardReplies = th.replies.map((label, i) => ({
      label,
      go: () => {
        if (i === th.hit) { this.finishBattle({ e: 0, p: s.bP, log: 'You answered the thought. The urge has nothing left!', ink: s.bInk }); return; }
        const n = this.enemyTurn({ e: s.bE, p: s.bP, log: 'That was the gambling talking. Try another answer.', ink: s.bInk, dodge: false });
        this.finishBattle(Object.assign(n, { round: s.bRound + 1 }));
      }
    }));
    const pShipSt = 'position: absolute; left: 4px; bottom: 34px; transition: transform .4s; transform: ' + (s.bDodge ? 'translateX(-14px) rotate(-4deg)' : 'none');
    const inhale = s.bMs < 3000;
    const breathScale = inhale ? 0.7 + 0.4 * (s.bMs / 3000) : 1.1 - 0.4 * ((s.bMs - 3000) / 3000);
    const signalMsg = 'Urge hitting hard right now.';
    const signalReply = s.crew1 ? 'Mom: I’m here. Calling you now.' : 'Harbor sailor: Ride it out with me. Ten minutes.';
    const chips = (list, cur, key) => list.map((label) => ({
      label, pressed: cur === label ? 'true' : 'false',
      go: () => this.setState({ [key]: label }),
      st: 'min-height: 34px; padding: 3px 8px; border-radius: 12px; font-size: 13px; font-weight: 800; ' + BTN + '; box-shadow: 0 3px 0 #3E2717; background: ' + (cur === label ? '#F6C94C' : '#ffffff')
    }));
    const lostUrge = s.bKind === 'pirates';

    // workshop
    const ICONS = {
      bow: [['M6 22Q20 6 34 22L30 32H10Z', '#A8693D'], ['M3 36Q6 30 12 32Q16 27 22 31Q28 28 33 33Q37 33 37 36Z', '#ffffff'], 'M9 26H31'],
      nest: [['M10 16H30L27 34H13Z', '#A8693D'], ['M20 3L31 7L20 11Z', flagC], 'M20 3V16M11 22H29'],
      cannons: [['M5 13L31 8Q37 10 35 17L8 22Z', '#55585e'], ['M10 35L20 19L30 35Z', '#A8693D'], 'M31 8V17'],
      sails: [['M8 7Q20 3 32 7Q34 13 32 18Q20 14 8 18Q6 13 8 7Z', sail], ['M5 21Q20 17 35 21Q37 27 35 33Q20 29 5 33Q3 27 5 21Z', sail], 'M20 3V37'],
      quarters: [['M4 11Q20 25 36 11Q20 19 4 11Z', '#FBF1DA'], ['M4 23Q20 37 36 23Q20 31 4 23Z', '#FBF1DA'], 'M4 11V7M36 11V7M4 23V19M36 23V19'],
      hull: [['M3 14H37L32 31H8Z', hullC], ['M0 0', 'none'], 'M5 20H35M7 25H33'],
      rudder: [['M14 10H29Q34 22 29 34H14Z', '#A8693D'], ['M0 0', 'none'], 'M14 3V37M18 17H27M18 26H27']
    };
    const PARTS = [
      ['bow', 'Bow', 64, 168, (t) => 'Crew signal ' + t.signal, (t) => 'Crew signal hits ' + t.signal],
      ['nest', 'Crow’s nest', 330, 168, (t) => t.nest ? 'First volley +' + t.nest : 'No effect yet', (t) => t.nest ? 'First volley +' + t.nest + ' dmg' : 'No effect yet'],
      ['cannons', 'Cannons', 64, 324, (t) => 'Volley ' + t.volley, (t) => 'Volley hits for ' + t.volley],
      ['sails', 'Sails', 330, 324, (t) => '+' + t.perDrill + ' shot a drill', (t) => t.perDrill + ' shot per drill'],
      ['quarters', 'Quarters', 64, 480, (t) => 'Answer at ' + Math.round(t.boardAt * 100) + '%', (t) => 'Answer at ' + Math.round(t.boardAt * 100) + '% urge'],
      ['hull', 'Hull', 330, 480, (t) => t.pmax + ' resolve', (t) => t.pmax + ' resolve in a fight'],
      ['rudder', 'Rudder', 197, 640, (t) => t.counter ? 'Counter ' + t.counter : 'Block only', (t) => t.counter ? 'Block + counter ' + t.counter : 'Block only']
    ];
    const upInfo = (id) => {
      const lvl = s.up[id];
      const max = lvl >= 4;
      const cost = 30 * lvl;
      const usePart = !max && s.parts > 0;
      return { lvl, max, cost, usePart, canUp: !max && (usePart || s.dabloons >= cost) };
    };
    const doUpgrade = (id, name) => {
      const u = upInfo(id);
      if (u.max) { this.flash(name + ' is fully upgraded'); return; }
      const up = Object.assign({}, s.up); up[id] = u.lvl + 1;
      if (u.usePart) { this.setState({ up, parts: s.parts - 1 }); this.flash(name + ' to level ' + (u.lvl + 1) + '!'); return; }
      if (s.dabloons < u.cost) { this.flash('Need ' + (u.cost - s.dabloons) + ' more dabloons'); return; }
      this.setState({ up, dabloons: s.dabloons - u.cost });
      this.flash(name + ' to level ' + (u.lvl + 1) + '!');
    };
    const partRing = PARTS.map(([id, name, x, y, eff]) => {
      const u = upInfo(id);
      const on = s.part === id;
      const ic = ICONS[id];
      return {
        name, lvl: String(u.lvl), effect: eff(st),
        nameSt: LILITA + 'font-size: ' + (name.length > 8 ? 12 : 14) + 'px; line-height: 1; white-space: nowrap',
        d1: ic[0][0], f1: ic[0][1], d2: ic[1][0], f2: ic[1][1], d3: ic[2],
        aria: name + ', level ' + u.lvl + ', ' + eff(st) + (u.max ? ', fully upgraded' : u.canUp ? ', upgrade ready' : ''),
        open: () => this.setState({ part: id }),
        st: 'position: absolute; left: ' + (x - 56) + 'px; top: ' + (y - 56) + 'px; width: 112px; height: 112px; box-sizing: border-box; padding: 0; border-radius: 50%; background: #BFE0EC; border: 3px solid #3E2717; box-shadow: ' + (on ? '0 0 0 5px #F6C94C, ' : '') + '0 4px 0 #3E2717; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #3E2717; text-align: center; z-index: 3',
        badge: u.max ? 'MAX' : '+',
        badgeSt: 'position: absolute; right: -6px; top: -4px; min-width: 26px; height: 26px; box-sizing: border-box; padding: 0 5px; border-radius: 13px; border: 2.5px solid #3E2717; font-size: ' + (u.max ? 10 : 16) + 'px; font-weight: 800; line-height: 1; align-items: center; justify-content: center; background: ' + (u.max ? '#A8D17F' : '#F6C94C') + '; display: ' + (u.max || u.canUp ? 'flex' : 'none')
      };
    });
    const skinItems = (list, slot, prefix) => list.map(([id, name, color, price, prem]) => {
      const key = prefix + id;
      const owned = s.owned.indexOf(key) >= 0;
      const on = s.skin[slot] === id;
      const locked = prem && !s.premium;
      return {
        name, tag: on ? 'On' : owned ? 'Use' : locked ? 'Premium' : String(price),
        aria: name + ' ' + slot + ', ' + (on ? 'in use' : owned ? 'owned' : locked ? 'premium' : price + ' dabloons'),
        swatch: 'width: 26px; height: 26px; border-radius: ' + (slot === 'flag' ? '6px' : '50%') + '; background: ' + color + '; border: 2.5px solid #3E2717' + (locked ? '; opacity: .45' : ''),
        tagSt: 'font-size: 11px; font-weight: 800; padding: 1px 6px; border-radius: 6px; border: 2px solid #3E2717; white-space: nowrap; background: ' + (on ? '#A8D17F' : owned ? '#ffffff' : locked ? '#E2D3B1' : '#F6C94C'),
        cardSt: 'height: 72px; padding: 3px 2px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #3E2717; background: ' + (on ? '#FFF8E6' : '#ffffff') + '; border: 3px solid #3E2717; box-shadow: ' + (on ? 'inset 0 0 0 2px #F6C94C' : '0 3px 0 #3E2717'),
        act: () => {
          const skin = Object.assign({}, s.skin); skin[slot] = id;
          if (owned) { this.setState({ skin }); return; }
          if (locked) { this.flash('Premium look'); return; }
          if (s.dabloons < price) { this.flash('Need ' + (price - s.dabloons) + ' more dabloons'); return; }
          this.setState({ skin, owned: s.owned.concat(key), dabloons: s.dabloons - price });
          this.flash(name + ' ' + slot + ' unlocked');
        }
      };
    });
    const LOOKS = { sails: ['SAIL COLOR', SAILS, 'sail', 's:'], hull: ['HULL PAINT', HULLS, 'hull', 'h:'], nest: ['FLAG ON THE NEST', FLAGS, 'flag', 'f:'] };
    const selPart = PARTS.find((x) => x[0] === s.part) || PARTS[2];
    const pu = upInfo(selPart[0]);
    const nextUp = Object.assign({}, s.up); nextUp[selPart[0]] = Math.min(4, pu.lvl + 1);
    const pic = ICONS[selPart[0]];
    const look = LOOKS[selPart[0]];
    const pp = {
      name: selPart[1],
      lvlLine: pu.max ? 'LVL 4 · fully upgraded' : 'LVL ' + pu.lvl + ' → ' + (pu.lvl + 1),
      now: selPart[5](st), next: pu.max ? 'Fully upgraded' : selPart[5](this.stats(nextUp)),
      d1: pic[0][0], f1: pic[0][1], d2: pic[1][0], f2: pic[1][1], d3: pic[2],
      btnLabel: pu.max ? 'Fully upgraded' : pu.usePart ? 'Upgrade · use 1 part' : 'Upgrade · ' + pu.cost + ' dabloons',
      btnSt: 'height: 52px; border-radius: 18px; ' + LILITA + 'font-size: 20px; ' + BTN + '; background: ' + (pu.max ? '#A8D17F' : pu.canUp ? '#F6C94C' : '#E2D3B1'),
      upgrade: () => doUpgrade(selPart[0], selPart[1]),
      hasLooks: !!look, looksLabel: look ? look[0] : '',
      looks: look ? skinItems(look[1], look[2], look[3]) : []
    };
    const ports = Math.min(4, s.up.cannons + 1);

    // chest
    const chestOpen = s.chestPhase === 'open';
    const ct = TIER[s.chestTier] || TIER.wood;
    const COIN_X = [-70, -42, -14, 14, 42, 70, 0];

    const slot = (n, filled, locked) => ({
      filled, empty: !filled && !locked, locked,
      aria: locked ? 'Second crew member, premium' : filled ? 'Mom, in your crew' : 'Invite a crew member',
      act: () => {
        if (locked) { this.flash('Premium adds a second crew'); return; }
        if (!filled) { this.setState(n === 1 ? { crew1: true } : { crew2: true }); this.flash('Invite sent'); }
      }
    });
    const crewSlots = [slot(1, s.crew1, false), slot(2, s.crew2, !s.premium)];

    const tabsDef = [['main', 'Voyage'], ['ship', 'Ship'], ['crew', 'Crew'], ['settings', 'Settings']];
    const tabs = tabsDef.map(([id, label]) => {
      const active = s.screen === id;
      return {
        label, current: active ? 'page' : 'false', color: active ? '#3E2717' : '#FBF1DA',
        st: 'height: 60px; margin: 0 3px; border-radius: 18px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; ' + (active ? 'background: #F6C94C; border: 3px solid #3E2717; box-shadow: 0 3px 0 #2a1a10' : 'background: transparent; border: 3px solid transparent'),
        labelSt: 'font-size: 11px; font-weight: 800; color: ' + (active ? '#3E2717' : '#FBF1DA'),
        isVoyage: id === 'main', isShip: id === 'ship', isCrew: id === 'crew', isSettings: id === 'settings',
        go: () => this.go(id)
      };
    });
    const bankFacts = [
      { text: 'Looks only for payments to betting merchants: sportsbooks, casinos, lottery.' },
      { text: 'Read-only. We never see your balance and can never move money.' },
      { text: 'Turn it off and delete the data anytime, in one tap.' }
    ];
    const bankPerks = [
      { label: 'Each checked betting-free day', value: '×2 dabloons' },
      { label: 'Weekly Kraken chest', value: '+25' },
      { label: 'Extra damage on the Kraken', value: '3 a day' }
    ];

    return {
      toastOn: s.toast !== '', toast: s.toast, screenBg,
      showWaves: ['main', 'onboard', 'crew', 'victory'].indexOf(s.screen) >= 0,
      isOnboard: s.screen === 'onboard', isMain: s.screen === 'main', isChallenge,
      isStorm: s.screen === 'storm', isIsland: s.screen === 'island', isWhale: s.screen === 'whale',
      isBattle: s.screen === 'battle', isUrgeStart: s.screen === 'urgeStart',
      isVictory: s.screen === 'victory',
      isHelp: s.screen === 'help', isRelapse: s.screen === 'relapse',
      isShip: s.screen === 'ship', isBank: s.screen === 'bank', isCrew: s.screen === 'crew', isSettings: s.screen === 'settings',
      showTabs: ['main', 'ship', 'crew', 'settings'].indexOf(s.screen) >= 0,

      stepDots, st0: s.step === 0, st1: s.step === 1, st2: s.step === 2, st3: s.step === 3, st4: s.step === 4, st5: s.step === 5,
      showNext: s.step < 4, showBack: s.step > 0,
      nextLabel: s.step === 0 ? 'Set sail' : s.step === 1 && !s.code ? 'Skip' : 'Next',
      name: s.name, code: s.code,
      onName: (e) => this.setState({ name: e.target.value }),
      onCode: (e) => this.setState({ code: e.target.value.toUpperCase() }),
      obNext: () => this.setState({ step: Math.min(5, s.step + 1) }),
      obBack: () => this.setState({ step: Math.max(0, s.step - 1) }),
      goalChips, goalAmtLabel: money(s.goalAmt),
      amtDown: () => this.setState({ goalAmt: Math.max(250, s.goalAmt - 250) }),
      amtUp: () => this.setState({ goalAmt: s.goalAmt + 250 }),
      consentToggles: [
        this.toggle('Share progress with my crew', s.share, () => this.setState({ share: !s.share })),
        this.toggle('Anonymous data to improve the app', s.research, () => this.setState({ research: !s.research }))
      ],
      blockNo: () => this.setState({ blockOn: false, step: 5 }), blockYes: () => this.setState({ blockOn: true, step: 5 }),
      bankNo: () => finish('off'), bankYes: () => finish('linked'),
      bankFacts, bankPerks,

      dabloons: s.dabloons, shot: s.shot, parts: s.parts,
      openLoot: () => this.setState({ lootOn: true }), closeLoot: () => this.setState({ lootOn: false }),
      lootOn: s.lootOn, lootRows,
      streakLabel: s.streak + '-day streak', bestLabel: 'best ' + s.best, weekDays,
      anchorTip: () => this.flash('Streak = betting-free days in a row. A slip restarts it but never takes your loot.'),
      stops, pathDone: done.join(' '), pathAhead: ahead.join(' '), legend,
      weekLabel: 'WEEK ' + Math.max(1, Math.floor((Math.max(1, s.claimed ? s.days : target) - 1) / 7) + 1),
      today, tm: this.med(58, today.rim, '#FBF1DA'),
      openBank: () => { this.setState({ bankFrom: s.screen }); this.go('bank'); },
      showBankUpsell: !banked && !s.claimed,
      sail, hullC, flagC,
      nestOp: s.up.nest >= 2 ? '1' : '0', bowOp: s.up.bow >= 2 ? '1' : '0', rudderOp: s.up.rudder >= 2 ? '1' : '0', quartersOp: s.up.quarters >= 2 ? '1' : '0',
      cp1: ports >= 1 ? '1' : '0', cp2: ports >= 2 ? '1' : '0', cp3: ports >= 3 ? '1' : '0', cp4: ports >= 4 ? '1' : '0',
      openUrge: () => this.go('urgeStart'),
      openHelp: () => this.go('help'),
      goMain: () => this.go('main'),
      leaveLabel: s.bKind === 'duel' ? 'Leave the duel' : s.bKind === 'kraken' ? 'Leave the Kraken fight' : 'Leave the urge fight',
      leaveBattle: () => {
        if (s.bKind === 'duel') { this.go('crew'); return; }
        this.go('main');
        this.flash(s.bKind === 'kraken' ? 'The Kraken waits until you’re ready.' : 'Left the fight. “I feel an urge” is here any time.');
      },

      enc, encDay: s.screen === 'storm' && s.urgeBreath ? 'STRONG URGE · 3 BREATHS' : 'DRILL · LOADS ' + st.perDrill + ' SHOT', heroSt, heroImgSt,
      stormDots: [0, 1, 2].map((i) => ({ st: 'width: 30px; height: 30px; border-radius: 10px; border: 3px solid #3E2717; background: ' + (i < s.stCycles ? '#5CB4B7' : '#ffffff') })),
      stormCountLabel: s.stCycles + ' of 3 breaths done',
      stormPrompt, holdRingSt,
      stormHint: s.stHint || 'The app times each breath, so the sea only calms when you really breathe.',
      holdStart: () => { if (s.stPhase === 'idle') this.setState({ stPhase: 'in', stMs: 0, holding: true, stHint: '' }); },
      holdEnd: () => {
        if (s.stPhase === 'in') this.setState({ stPhase: 'idle', stMs: 0, holding: false, stHint: 'Hold a little longer, 4 seconds in.' });
        else if (s.stPhase === 'ready') this.setState({ stPhase: 'out', holding: false });
        else if (s.holding) this.setState({ holding: false });
      },
      stepsLabel: s.steps.toLocaleString('en-US'), stepRingSt,
      walkLabel: s.walking ? 'Walking…' : 'Start shore leave',
      walkBtnSt: 'margin-top: auto; height: 54px; border-radius: 18px; ' + LILITA + 'font-size: 20px; ' + BTN + '; background: ' + (s.walking ? '#E2D3B1' : '#F6C94C'),
      startWalk: () => { if (!s.walking) this.setState({ walking: true }); },
      whaleTo: 'To: ' + (s.crew1 ? 'Mom (your crew)' : 'the Harbor, an anonymous peer group'),
      whaleChips, whaleMsg: s.whaleMsg || '',
      whalePicking: s.whaleState === 'pick', whaleWaiting: s.whaleState === 'wait', whaleReplied: s.whaleState === 'reply',
      whaleWaitLabel: who + ' has your signal…', whaleReply: reply,
      sendBtnSt: 'margin-top: auto; height: 54px; border-radius: 18px; ' + LILITA + 'font-size: 20px; ' + BTN + '; background: #F6C94C; opacity: ' + (s.whaleMsg ? 1 : 0.4),
      sendSignal: () => { if (s.whaleMsg) this.setState({ whaleState: 'wait', waitMs: 0 }); },
      claimWhale: () => {
        this.setState({ crewNote: s.crew1 ? '“' + reply.replace('Mom: ', '') + '”' : s.crewNote });
        this.finishDrill('whale');
      },

      urgeLevels: [['Mild', 'I can handle it', 30], ['Strong', 'It’s pulling at me · breathe it out', 45], ['Overwhelming', 'I might bet soon', 60]].map(([label, sub, hp]) => ({
        label, sub,
        go: () => {
          if (hp === 45) {
            this.setState({ urgeBreath: true, stPhase: 'idle', stMs: 0, stCycles: 0, holding: false, stHint: '' });
            this.go('storm');
            return;
          }
          this.setState(this.battleInit('pirates', s, hp));
          this.go('battle');
          if (hp === 60) this.flash('Big one. Signal your crew first.');
        },
        st: 'display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 12px 16px; border: 3px solid #3E2717; border-radius: 20px; box-shadow: 0 5px 0 #3E2717; text-align: left; color: #3E2717; background: ' + (hp === 60 ? '#F6C94C' : '#FBF1DA')
      })),

      bTitle: B.title, shotLabel: s.shot + ' shot',
      sceneSt: 'position: relative; height: 330px; flex-shrink: 0; border-radius: 24px; border: 3px solid #3E2717; box-shadow: 0 5px 0 #3E2717; overflow: hidden; background: ' + (s.bKind === 'kraken' ? 'linear-gradient(180deg, #6C7FB0 0%, #3F6F9E 100%)' : 'linear-gradient(180deg, #CFEFF0 0%, #8FD5D0 100%)'),
      waveFill: s.bKind === 'kraken' ? '#2F5A86' : '#5CB4B7',
      bEnemyName: B.name, bEhpLabel: s.bE + '/' + s.bEmax, bEhpAria: B.name + ' strength ' + s.bE + ' of ' + s.bEmax,
      eSegs: seg(s.bE, s.bEmax, '#DD5A3E'),
      bIntent: s.bPhase === 'fight' ? 'Next: ' + nm[0] + (nm[1] > 0 ? ' −' + nm[1] : '') : B.name,
      bShowImg: s.bKind !== 'duel', bShowShip: s.bKind === 'duel', bImg: B.img, bImgAlt: B.alt, bImgSt: B.imgSt,
      bHasTaunt: s.bKind === 'pirates' && s.bPhase === 'fight', bTaunt: th.say, bTauntWho: 'THE URGE SAYS',
      pShipSt, bPhpLabel: (s.bKind === 'pirates' ? 'Resolve ' : 'Hull ') + s.bP + '/' + s.bPmax, bPhpAria: 'Your ' + (s.bKind === 'pirates' ? 'resolve' : 'hull') + ' ' + s.bP + ' of ' + s.bPmax,
      pSegs: seg(s.bP, s.bPmax, '#7DBB5C'),
      bLogOn: s.bLog !== '' && (s.bPhase === 'fight' || s.bPhase === 'board'), bLog: s.bLog,
      bFight: s.bPhase === 'fight', bIntro: s.bPhase === 'intro', bBoard: s.bPhase === 'board', bFinal: s.bPhase === 'final', bLost: s.bPhase === 'lost',
      bBreath: s.bPhase === 'breath', bSignal: s.bPhase === 'signal',
      breathWord: inhale ? 'Breathe in…' : 'Breathe out…',
      breathInnerSt: 'width: 120px; height: 120px; border-radius: 50%; background: #5CB4B7; border: 3px solid #3E2717; display: flex; align-items: center; justify-content: center; ' + LILITA + 'font-size: 19px; color: #ffffff; text-shadow: 0 2px 0 #3E2717; transition: transform .1s linear; transform: scale(' + breathScale.toFixed(3) + ')',
      signalTo: 'Signal sent to ' + (s.crew1 ? 'Mom' : 'the Harbor'), signalMsg, signalReply, bReplied: s.bMs >= 1500,
      signalWait: s.bMs >= 1500 ? 'Reinforcements incoming!' : (s.crew1 ? 'Mom' : 'The Harbor') + ' has your signal…',
      bActions, boardReplies,
      engage: () => this.setState({ bPhase: 'fight', bLog: 'The Kraken rises with ' + s.bE + ' left.' }),
      krHits: [
        { label: wk.wd + ' betting-free days this week', dmg: '−' + wk.clean },
        banked ? { label: 'Bank checked all ' + wk.wd + ' days', dmg: '−' + wk.bank } : { label: 'Bank check off: link it to hit harder', dmg: '0' },
        { label: s.urgesBeaten + ' urge' + (s.urgesBeaten === 1 ? '' : 's') + ' beaten', dmg: '−' + wk.urges },
        { label: 'Crew answered ' + s.crewReplies + ' time' + (s.crewReplies === 1 ? '' : 's'), dmg: '−' + wk.crew },
        { label: 'Shields held ' + (s.blockOn ? wk.wd : 0) + ' days', dmg: '−' + wk.shield }
      ],
      planWhenChips: chips(['Game night', 'Payday', 'Late at night', 'After a bad day'], s.planWhen, 'planWhen'),
      planDoChips: chips(['Shields up all night', 'Watch with my crew', 'Phone in another room'], s.planDo, 'planDo'),
      strikeSt: 'margin-top: auto; flex-shrink: 0; height: 48px; border-radius: 18px; ' + LILITA + 'font-size: 21px; ' + BTN + '; color: #ffffff; background: #DD5A3E; opacity: ' + (s.planWhen && s.planDo ? 1 : 0.5),
      strike: () => {
        if (!s.planWhen || !s.planDo) { this.flash('Pick a moment and a plan'); return; }
        this.finishBattle({ e: 0, p: s.bP, log: 'Final blow!', ink: false });
      },
      lostTitle: lostUrge ? 'This one is big.' : 'Your hull gave out.',
      lostBody: lostUrge ? 'That’s OK. Strong urges are when a person helps most. Nothing you earned is lost.' : 'Your crew patched her up. Nothing is lost, and the Kraken will wait.',
      lostBtnLabel: lostUrge ? 'Talk to someone now' : 'Back to the map',
      lostGo: () => this.go(lostUrge ? 'help' : 'main'),

      winTitle: s.lastTitle || 'STOP CLEARED!', winLine: s.lastLine,
      chestOpen, chestClosed: !chestOpen,
      chestAria: chestOpen ? 'Chest opened' : 'Open the chest',
      chestTag: (s.lastRewards || []).map((r) => r.label + ' ' + r.name).join(' · '),
      chestBody: ct[0], chestBand: ct[1],
      openChest: () => {
        if (s.chestPhase !== 'closed') return;
        this.setState({ chestPhase: 'shake' });
        clearTimeout(this.chestTimer);
        this.chestTimer = setTimeout(() => this.setState({ chestPhase: 'open' }), 600);
      },
      raysSt: 'position: absolute; left: 50%; top: 50%; width: 340px; height: 340px; margin: -170px 0 0 -170px; border-radius: 50%; background: repeating-conic-gradient(rgba(255,236,160,.8) 0deg 9deg, rgba(255,236,160,0) 9deg 22deg); -webkit-mask-image: radial-gradient(circle, #000 22%, transparent 68%); mask-image: radial-gradient(circle, #000 22%, transparent 68%); transition: opacity .5s; animation: ta-spin 14s linear infinite; opacity: ' + (chestOpen ? 1 : 0),
      chestWrapSt: 'position: absolute; left: 50%; top: 50%; width: 200px; height: 200px; margin: -78px 0 0 -100px; transform-origin: 50% 90%; animation: ' + (s.chestPhase === 'closed' ? 'ta-bob 2.2s ease-in-out infinite' : s.chestPhase === 'shake' ? 'ta-shake .55s ease-in-out' : 'none'),
      glowSt: 'position: absolute; left: 28px; top: 88px; width: 144px; height: 26px; border-radius: 50%; background: #FFE58A; box-shadow: 0 0 40px 16px rgba(255,229,138,.85); transition: opacity .4s; opacity: ' + (chestOpen ? 1 : 0),
      lidSt: 'position: absolute; left: 0; top: 23px; transform-origin: 10% 100%; transition: transform .55s cubic-bezier(.3,1.6,.5,1); transform: ' + (chestOpen ? 'translate(-4px, -30px) rotate(-24deg)' : 'none'),
      chestCoins: COIN_X.map((dx, i) => ({ st: 'position: absolute; left: ' + (89 + dx) + 'px; top: ' + (84 - Math.abs(dx) / 5) + 'px; width: 22px; height: 22px; box-sizing: border-box; border-radius: 50%; background: #F6C94C; border: 3px solid #3E2717; animation: ta-fly 1s ease-out ' + (i * 80) + 'ms both' })),
      winRewards: (s.lastRewards || []).map((r, i) => ({
        coin: r.kind === 'coin', part: r.kind === 'part', shot: r.kind === 'shot', bank: r.kind === 'bank', label: r.label, name: r.name,
        st: 'display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 78px; padding: 10px 6px 8px; border-radius: 16px; background: ' + (r.kind === 'bank' ? '#D6F0EF' : '#FBF1DA') + '; border: 3px solid #3E2717; box-shadow: 0 4px 0 #3E2717; animation: ta-pop .5s cubic-bezier(.3,1.6,.5,1) both; animation-delay: ' + (250 + i * 150) + 'ms'
      })),
      sailOn: () => {
        this.go('main');
        if (s.lastWin === 'claim' && this.isKraken(s.days)) this.flash('The Kraken waits at stop ' + s.days);
        else if (s.lastWin === 'claim') this.flash('Ship sailed to stop ' + s.days);
        else this.flash('Loot stowed');
      },

      relapseLine: 'Your streak restarts, but your best of ' + s.best + ' stays. Your ship, loot and betting-free days are safe.',
      relapseDays: String(s.days),
      keptRows: [
        { label: 'Your ship and ' + Object.values(s.up).reduce((a, b) => a + b, 0) + ' upgrade levels', tag: 'Kept' },
        { label: s.dabloons + ' dabloons and ' + s.shot + ' cannon shot', tag: 'Kept' },
        { label: 'Best streak: ' + s.best + ' days', tag: 'Kept' }
      ],

      blockOn: s.blockOn,
      blockT: this.toggle('Block betting apps', s.blockOn, () => this.setState({ blockOn: !s.blockOn })),
      hasCrew: s.crew1, crewNote: s.crewNote,
      pingCrew: () => this.flash('Crew notified'),

      partRing, pp, sheetOn: !!s.part, closePart: () => this.setState({ part: null }),
      crewSlots,
      startDuel: () => { this.setState(this.battleInit('duel', s)); this.go('battle'); },

      bankOff: !banked, bankLinked: banked,
      bankBack: () => this.go(s.bankFrom || 'settings'),
      linkLabel: s.bank === 'linking' ? 'Connecting securely…' : 'Link my bank, read-only',
      linkBtnSt: 'height: 58px; display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 18px; ' + LILITA + 'font-size: 20px; ' + BTN + '; background: ' + (s.bank === 'linking' ? '#E2D3B1' : '#F6C94C'),
      spinnerSt: 'width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 3px solid #3E2717; border-top-color: transparent; animation: ta-spinner .8s linear infinite; display: ' + (s.bank === 'linking' ? 'block' : 'none'),
      linkBank: () => { if (s.bank === 'off') this.setState({ bank: 'linking', bankMs: 0 }); },
      unlinkBank: () => { this.setState({ bank: 'off' }); this.flash('Unlinked. Bank data deleted.'); },
      bankDays: ['M', 'T', 'W', 'T', 'F', 'S', 'Today'].map((label, i) => ({
        label, mark: i < 6 ? '✓' : '…',
        st: 'width: 100%; height: 34px; border-radius: 10px; border: 2.5px solid #3E2717; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800; background: ' + (i < 6 ? '#A8D17F' : '#E2D3B1')
      })),
      bankWeekLabel: '+' + (wk.wd * 10),
      bankStatus: banked ? 'On · read-only · no betting found this week' : 'Off · opt in for double dabloons',

      settingToggles: [
        this.toggle('Shields: block betting apps', s.blockOn, () => this.setState({ blockOn: !s.blockOn })),
        this.toggle('Share progress with crew', s.share, () => this.setState({ share: !s.share })),
        this.toggle('Anonymous research data', s.research, () => this.setState({ research: !s.research }))
      ],
      exportData: () => this.flash('Export ready'),
      confirmDelete: s.confirmDelete,
      askDelete: () => this.setState({ confirmDelete: true }),
      cancelDelete: () => this.setState({ confirmDelete: false }),
      doDelete: () => this.setState({
        screen: 'onboard', step: 0, name: '', code: '', premium: false, days: 0, streak: 0, best: 0, dabloons: 0, shot: 0, parts: 0,
        claimed: false, drillDone: false, krakenDone: false, enc: null, urgesBeaten: 0, crewReplies: 0,
        up: { bow: 1, nest: 1, cannons: 1, sails: 1, quarters: 1, hull: 1, rudder: 1 },
        skin: { sail: 'canvas', hull: 'oak', flag: 'jolly' }, owned: ['s:canvas', 'h:oak', 'f:jolly'],
        crew1: false, crew2: false, confirmDelete: false, bank: 'off', part: null
      }),

      tabs
    };
  }
}

const TA = (() => {
  const app = document.getElementById('app');
  const TPL = document.getElementById('tpl').textContent;
  const SCREENS = [{"id":"Onboarding","label":"1 · Welcome"},{"id":"Code","label":"2 · Access code"},{"id":"Goal","label":"3 · Treasure goal"},{"id":"Consent","label":"4 · Consent"},{"id":"Block","label":"5 · Shields"},{"id":"BankOnboard","label":"6 · Bank check (optional)"},{"id":"Main","label":"Morning · bank checked"},{"id":"MainSelf","label":"Morning · check in yourself"},{"id":"MainDrill","label":"Today · optional drill"},{"id":"MainKraken","label":"Today · weekly Kraken"},{"id":"MainDone","label":"Today · all set"},{"id":"Loot","label":"Loot guide"},{"id":"Storm","label":"Drill · storm breathing"},{"id":"Island","label":"Drill · shore leave steps"},{"id":"Whale","label":"Drill · crew check-in"},{"id":"UrgeStart","label":"Urge · how strong"},{"id":"UrgeCalm","label":"Urge · strong: breathe it out"},{"id":"UrgeBattle","label":"Urge · fight with skills"},{"id":"UrgeBreath","label":"Urge · breathing volley"},{"id":"UrgeSignal","label":"Urge · crew reinforcements"},{"id":"UrgeBoard","label":"Urge · answer the thought"},{"id":"KrakenIntro","label":"Kraken · your week hits it"},{"id":"KrakenBattle","label":"Kraken · battle"},{"id":"KrakenFinal","label":"Kraken · plan as final blow"},{"id":"Chest","label":"Chest · closed, tag shows loot"},{"id":"ChestOpen","label":"Chest · betting-free day"},{"id":"UrgeChest","label":"Chest · urge beaten"},{"id":"BossChest","label":"Chest · Kraken"},{"id":"Day30","label":"Chest · Day 30"},{"id":"Help","label":"Help"},{"id":"Relapse","label":"Slip · back on course"},{"id":"Ship","label":"Ship upgrades"},{"id":"ShipCannons","label":"Ship upgrades · cannons"},{"id":"ShipSails","label":"Ship upgrades · sail colors"},{"id":"Bank","label":"Bank check · opt in"},{"id":"BankLinked","label":"Bank check · linked"},{"id":"Crew","label":"Crew"},{"id":"Duel","label":"Friendly duel"},{"id":"Settings","label":"Settings"}];
  let comp = null, handlers = [], raf = 0;
  const get = (scope, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), scope);
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  function findClose(str, from, tag) {
    let depth = 1; const re = new RegExp('<' + tag + '[\\s>]|</' + tag + '>', 'g'); re.lastIndex = from; let m;
    while ((m = re.exec(str))) { if (m[0][1] === '/') { if (--depth === 0) return m.index; } else depth++; }
    throw new Error('unclosed ' + tag);
  }
  function holes(str, scope) {
    return str
      .replace(/\son([A-Z]\w*)="\{\{([^}]+)\}\}"/g, (_, ev, p) => {
        const fn = get(scope, p);
        if (typeof fn !== 'function') return '';
        return ' data-on-' + ev.toLowerCase() + '="' + (handlers.push(fn) - 1) + '"';
      })
      .replace(/\{\{([^}]+)\}\}/g, (_, p) => { const v = get(scope, p); return v == null ? '' : esc(v); });
  }
  function render(str, scope) {
    let out = ''; let i = 0;
    const re = /<sc-(for|if)\s([^>]*)>/g; let m;
    while ((m = re.exec(str))) {
      out += holes(str.slice(i, m.index), scope);
      const tag = 'sc-' + m[1];
      const innerStart = m.index + m[0].length;
      const close = findClose(str, innerStart, tag);
      const inner = str.slice(innerStart, close);
      const attr = (n) => (m[2].match(new RegExp(n + '="\\{\\{([^}]+)\\}\\}"')) || [])[1];
      if (m[1] === 'if') { if (get(scope, attr('value'))) out += render(inner, scope); }
      else {
        const as = m[2].match(/as="(\w+)"/)[1];
        for (const it of get(scope, attr('list')) || []) out += render(inner, Object.assign({}, scope, { [as]: it }));
      }
      i = close + tag.length + 3; re.lastIndex = i;
    }
    return out + holes(str.slice(i), scope);
  }
  function draw() {
    raf = 0;
    handlers = [];
    const next = document.createElement('div');
    next.id = 'app';
    next.innerHTML = render(TPL, comp.renderVals());
    morphdom(app, next);
  }
  function schedule() { if (!raf) { raf = 1; queueMicrotask(draw); } }
  function mount(start) {
    if (comp && comp.componentWillUnmount) comp.componentWillUnmount();
    comp = new Component({ start });
    TA.comp = comp;
    comp.componentDidMount();
    draw();
  }
  const EVENTS = [['click', 'click'], ['pointerdown', 'pointerdown'], ['pointerup', 'pointerup'], ['pointerleave', 'pointerleave'], ['change', 'input']];
  for (const [attr, type] of EVENTS) {
    app.addEventListener(type, (e) => {
      const el = e.target.closest && e.target.closest('[data-on-' + attr + ']');
      if (!el || !app.contains(el)) return;
      if (attr === 'pointerleave' && el !== e.target) return;
      const fn = handlers[+el.getAttribute('data-on-' + attr)];
      if (fn) fn(e);
    }, true);
  }
  return { mount, schedule, SCREENS, comp: null };
})();

(() => {
  const sel = document.getElementById('screen');
  for (const s of TA.SCREENS) { const o = document.createElement('option'); o.value = s.id; o.textContent = s.label; sel.appendChild(o); }
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); return TA.SCREENS.some((s) => s.id === id) ? id : 'Onboarding'; };
  const open = (id) => { sel.value = id; TA.mount(id); };
  sel.addEventListener('change', () => { location.hash = sel.value; });
  window.addEventListener('hashchange', () => open(fromHash()));
  document.getElementById('restart').addEventListener('click', () => { if (location.hash && location.hash !== '#Onboarding') location.hash = 'Onboarding'; else open('Onboarding'); });
  const notes = document.getElementById('notes');
  const notesBtn = document.getElementById('notesBtn');
  const setNotes = (show) => {
    notes.hidden = !show;
    notesBtn.textContent = show ? 'Hide guide' : 'How it works';
    notesBtn.setAttribute('aria-expanded', String(show));
    try { localStorage.setItem('ta-notes', show ? 'shown' : 'hidden'); } catch (e) {}
    fit();
  };
  let saved = null;
  try { saved = localStorage.getItem('ta-notes'); } catch (e) {}
  notesBtn.addEventListener('click', () => setNotes(notes.hidden));
  document.getElementById('notesClose').addEventListener('click', () => setNotes(false));
  const stage = document.getElementById('stage');
  const fit = () => {
    const top = stage.getBoundingClientRect().top;
    const k = Math.min(1, (window.innerHeight - top - 16) / 884, (document.documentElement.clientWidth - 24) / 430);
    stage.style.setProperty('--k', Math.max(0.5, k).toFixed(3));
  };
  window.addEventListener('resize', fit);
  setNotes(saved ? saved === 'shown' : window.innerWidth > 860);
  open(fromHash());
})();
