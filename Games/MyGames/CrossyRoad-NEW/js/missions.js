/* Three rotating goals that pay out coins. */
(function (CR) {
  'use strict';

  const define = (id) => CR.MISSIONS.find((m) => m.id === id);

  function fill(justFinished) {
    const list = CR.save.missions;
    while (list.length < 3) {
      const taken = new Set(list.map((m) => m.id));
      const taking = new Set(list.map((m) => define(m.id).stat));
      let options = CR.MISSIONS.filter((m) => !taken.has(m.id) && m.id !== justFinished);
      const varied = options.filter((m) => !taking.has(m.stat));
      if (varied.length) options = varied;
      list.push({ id: options[Math.floor(Math.random() * options.length)].id, progress: 0 });
    }
  }

  CR.missions = {
    list() {
      fill();
      return CR.save.missions.map((m) => ({ ...define(m.id), progress: m.progress }));
    },

    newRun() {
      fill();
      CR.save.missions.forEach((m) => {
        if (define(m.id).run) m.progress = 0;
      });
    },

    /* Returns the missions completed by this event. */
    track(stat, value = 1) {
      fill();
      const done = [];
      const list = CR.save.missions;
      for (let i = list.length - 1; i >= 0; i--) {
        const def = define(list[i].id);
        if (def.stat !== stat) continue;
        list[i].progress = def.run ? Math.max(list[i].progress, value) : list[i].progress + value;
        if (list[i].progress >= def.goal) {
          done.push(def);
          CR.save.coins += def.reward;
          list.splice(i, 1);
        }
      }
      if (done.length) {
        fill(done[0].id);
        CR.persist();
      }
      return done;
    }
  };
})(window.CR);
