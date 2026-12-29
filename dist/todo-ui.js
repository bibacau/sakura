'use strict';

let calendarPane = 'calendar';
const taskFolds = new Map();

function rememberTaskFolds() {
  document.querySelectorAll('[data-task-fold]').forEach(details => {
    taskFolds.set(details.dataset.taskFold, details.open);
  });
}

function taskGroup(id, label, contents) {
  const key = 'home:' + id;
  return `<details class="home-task-group task-group-fold" data-category="${id}" data-task-fold="${key}" ${taskFolds.get(key) !== false ? 'open' : ''}>
    <summary><span>${label}</span><span class="fold-arrow" aria-hidden="true">⌄</span></summary>
    <div class="task-group-body">${contents}</div>
  </details>`;
}

function calendarSwitcher() {
  return `<div class="tabs calendar-switch" role="group" aria-label="Calendar section">
    ${[['calendar','Calendar'],['todos','To-do list']].map(([id, label]) =>
      `<button type="button" data-calendar-pane="${id}" class="${calendarPane === id ? 'active' : ''}" aria-pressed="${calendarPane === id}">${label}</button>`
    ).join('')}
  </div>`;
}

function todoDate(task, date) {
  return new Intl.DateTimeFormat(undefined, {
    ...(task.zoneId ? {timeZone: task.zoneId} : {}),
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  }).format(date);
}

function todoDeadline(task) {
  return Planner.base(task, state.settings);
}

function orderedTodos(sort = state.settings.todoSort || 'custom') {
  const positions = new Map((state.settings.todoOrder || []).map((id, index) => [id, index]));
  const added = task => task.createdAt || task.revision || 0;
  const rows = state.tasks.filter(task => task.kind === 'todo' && !task.archived)
    .map(task => ({task, due: todoDeadline(task)}));
  return rows.sort((a, b) => Number(Planner.todoDone(a.task)) - Number(Planner.todoDone(b.task))
    || (sort === 'due' ? (Number.isFinite(a.due)?a.due:Infinity) - (Number.isFinite(b.due)?b.due:Infinity)
      : sort === 'custom' ? (positions.get(a.task.id) ?? Infinity) - (positions.get(b.task.id) ?? Infinity) : 0)
    || added(a.task) - added(b.task));
}

function todoCard({task, due}, reorder = false, occurrence = '') {
  const checked = Planner.todoDone(task);
  const id = esc(task.id);
  const key = esc('todo:' + task.id + ':' + occurrence);
  const interval = task.todoReminder;
  const offsets = task.reminders.filter(item => Number(item.value) > 0 && !item.todoInterval);
  const reminderSummary = [
    interval ? `Every ${interval.every} ${interval.unit}, starting ${interval.start} ${interval.unit} before` : '',
    ...offsets.map(item => `${Math.abs(item.value)} ${item.unit} before`)
  ].filter(Boolean).join(' · ');
  return `<article class="task todo-row ${checked ? 'todo-done' : ''}" ${reorder ? `data-todo-row="${id}"` : ''}>
    <input type="checkbox" class="todo-check" data-todo-check="${id}" aria-label="Complete ${esc(task.title)}" ${checked ? 'checked' : ''}>
    <details data-task-fold="${key}" ${taskFolds.get('todo:' + task.id + ':' + occurrence) ? 'open' : ''}>
      <summary>
        <span class="todo-title">${esc(task.title)}</span>
        ${task.noDeadline ? '<span class="muted">No deadline</span>' : `<time datetime="${new Date(due).toISOString()}">${esc(todoDate(task, due))}</time>`}
        <span class="fold-arrow" aria-hidden="true">⌄</span>
      </summary>
      <div class="todo-details">
        ${task.description ? `<p>${esc(task.description)}</p>` : ''}
        <dl>
          <dt>Added</dt><dd>${esc(todoDate(task, task.createdAt || task.revision || due))}</dd>
          <dt>Deadline</dt><dd>${task.noDeadline ? 'No deadline' : esc(todoDate(task, due))}</dd>
          <dt>Reminders</dt><dd>${reminderCountText(Planner.todoReminderCount(task, Date.now()))}${reminderSummary ? ` · ${esc(reminderSummary)}` : ''}</dd>
          <dt>After completion</dt><dd>${esc(task.todoAfterDone ? alertModeLabels[task.todoAfterDone] : 'Alarms off')}</dd>
        </dl>
        <button type="button" class="text-btn" data-edit="${id}">Edit to-do</button>
      </div>
    </details>
    ${reorder ? `<button type="button" class="todo-grip" data-todo-grip="${id}" aria-label="Reorder ${esc(task.title)}. Use the up and down arrow keys." title="Hold to reorder">⠿</button>` : ''}
  </article>`;
}

function todoPage() {
  const sort = state.settings.todoSort || 'added';
  const custom = sort === 'custom';
  return `${calendarSwitcher()}
    <div class="heading-row">
      <div><h1>To-do list</h1><p>Keep track of what’s due and what’s done.</p></div>
      <button class="primary" data-new="todo">＋ Add to-do</button>
    </div>
    <label class="todo-sort">Sort by
      <select id="todo-sort">${[['added','Time added'],['due','Due date'],['custom','Custom order']]
        .map(([id,label]) => `<option value="${id}" ${sort === id ? 'selected' : ''}>${label}</option>`).join('')}</select>
    </label>
    <p class="hint">${custom ? 'Press and hold any part of a task to move it. Checked tasks stay at the bottom.' : 'Drag the grip to switch to Custom order.'}</p>
    <div id="todo-list">${orderedTodos(sort).map(row => todoCard(row, true)).join('')
      || '<p class="muted">No to-dos yet.</p>'}</div>`;
}

function updateTodoForm(form) {
  const isTodo = form.elements.kind.value === 'todo';
  $('#todo-no-deadline').hidden = !isTodo;
  const noDeadline = isTodo && form.elements.noDeadline.checked;
  $('#todo-options').hidden = !isTodo || noDeadline;
  $('#date-fields').hidden = form.elements.kind.value === 'timer' || noDeadline;
  form.elements.date.required = form.elements.kind.value !== 'timer' && !noDeadline;
  $('#plan-options').hidden = form.elements.kind.value === 'timer' || noDeadline;
  $('#todo-after-done').hidden = !form.elements.keepTodoAlarms.checked;
  const intervals = isTodo && form.elements.useTodoInterval.checked;
  $('#todo-interval-fields').hidden = !intervals;
  $('#todo-interval-fields').querySelectorAll('input, select').forEach(field => { field.disabled = !intervals; });
  $('#plan-repeat-fields').hidden = isTodo;
  $('#plan-repeat-fields').querySelectorAll('input, select').forEach(field => { field.disabled = isTodo; });
  $('#plan-escalation').hidden = isTodo;
  $('#offset-help').hidden = isTodo;
  form.elements.time.required = isTodo && !noDeadline;
  if (isTodo) updateTodoPreview(form);
}

function loadTodoForm(form, task) {
  form.elements.noDeadline.checked = task.noDeadline === true;
  form.elements.keepTodoAlarms.checked = Boolean(task.todoAfterDone);
  form.elements.todoAfterDone.value = task.todoAfterDone || 'vibrate';
  form.elements.useTodoInterval.checked = Boolean(task.todoReminder);
  if (task.todoReminder) {
    form.elements.todoIntervalEvery.value = task.todoReminder.every;
    form.elements.todoIntervalStart.value = task.todoReminder.start;
    form.elements.todoIntervalUnit.value = task.todoReminder.unit;
    form.elements.todoIntervalMode.value = task.todoReminder.alertMode || '';
  }
  updateTodoForm(form);
}

function saveTodoForm(form, task, prior) {
  task.todoDoneAt = prior?.todoDoneAt || 0;
  task.todoAfterDone = form.elements.keepTodoAlarms.checked ? form.elements.todoAfterDone.value : '';
  if (prior?.skipBefore !== undefined) task.skipBefore = prior.skipBefore;
  if (Planner.todoDone(prior) && task.todoAfterDone !== prior.todoAfterDone) task.skipBefore = Date.now();
  task.repeat = {unit:'', every:1, count:0};
  task.escalate = false;
  task.noDeadline = form.elements.noDeadline.checked;
  if(task.noDeadline){
    task.reminders=[];
    task.todoAfterDone='';
    delete task.anchorAt;
    task.date='';
    task.time='';
    return;
  }
  task.todoReminder = todoIntervalSettings(form);
  task.reminders = combineTodoReminders(task);
}

function todoIntervalSettings(form) {
  if (!form.elements.useTodoInterval.checked) return undefined;
  return {
    every: Number(form.elements.todoIntervalEvery.value),
    start: Number(form.elements.todoIntervalStart.value),
    unit: form.elements.todoIntervalUnit.value,
    alertMode: form.elements.todoIntervalMode.value
  };
}

function combineTodoReminders(task) {
  const due = Planner.base(task);
  const intervals = task.todoReminder ? Planner.intervalOffsets(task.todoReminder) : [];
  const times = new Set();
  return [...task.reminders, ...intervals].filter(reminder => {
    if (reminder.value < 0) return false;
    const at = Planner.reminderAt(due, reminder, task.zoneId);
    if (times.has(at)) return false;
    times.add(at);
    return true;
  });
}

function todoScheduleText(task, now) {
  const count = Planner.todoReminderCount(task, now);
  const deadline = todoDate(task, Planner.base(task));
  const interval = task.todoReminder;
  const cadence = interval ? ` Interval reminders repeat every ${interval.every} ${interval.unit}.` : '';
  return `${reminderCountText(count)} before the deadline on ${deadline}.${cadence} The deadline alarm is separate.`;
}

function reminderCountText(count) {
  return count === 1 ? '1 upcoming reminder' : `${count} upcoming reminders`;
}

function updateTodoPreview(form) {
  if (form.elements.kind.value !== 'todo') return;
  const preview = $('#todo-reminder-preview');
  try {
    if(form.elements.noDeadline.checked){preview.textContent='No deadline or scheduled reminders.';return;}
    const date = form.elements.date.value, time = form.elements.time.value;
    if (!date || !time) {
      preview.textContent = 'Choose a deadline to see the reminder count.';
      return;
    }
    const prior = state.tasks.find(task => task.id === form.elements.id.value);
    const zoneId = prior?.zoneId || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const task = {
      kind: 'todo', zoneId, anchorAt: PlanImport.resolve(date, time, zoneId).at,
      todoDoneAt: prior?.todoDoneAt,
      todoAfterDone: form.elements.keepTodoAlarms.checked ? form.elements.todoAfterDone.value : '',
      todoReminder: todoIntervalSettings(form), reminders: readOffsets($('#offsets'))
    };
    task.reminders = combineTodoReminders(task);
    preview.textContent = todoScheduleText(task, Date.now());
  } catch (error) {
    preview.textContent = 'Enter valid reminder offsets and intervals to see the count.';
  }
}

function confirmTodoReminders(task) {
  const now = Date.now();
  return Planner.todoReminderCount(task, now) <= 10 ||
    confirm(todoScheduleText(task, now) + ' Save this plan?');
}

function changeTodoCheck(input) {
  const id = input.dataset.todoCheck;
  const task = state.tasks.find(item => item.id === id);
  if (!task) return;
  const before = JSON.parse(JSON.stringify(state));
  const wasChecked = Planner.todoDone(task);
  try {
    if (native) {
      const data = Planner.validateBackup(JSON.parse(Android.setTodoDone(id, input.checked)));
      state = {...data, settings: {...defaults, ...data.settings}};
    } else {
      Planner.setTodoDone(task, input.checked, Date.now());
      if (!save()) throw Error('The change could not be saved.');
    }
    if (activeAlert?.id === id) {
      stopSound();
      activeAlert = null;
      if ($('#alert-dialog').open) $('#alert-dialog').close();
    }
    render();
    [...document.querySelectorAll('[data-todo-check]')].find(check => check.dataset.todoCheck === id)?.focus({preventScroll:true});
  } catch (error) {
    state = before;
    input.checked = wasChecked;
    toast('Could not update the to-do. ' + error.message);
  }
}

function reorderTodo(id, targetId, focusGrip = false) {
  if (id === targetId) return;
  const rows = orderedTodos();
  const from = rows.findIndex(({task}) => task.id === id);
  const to = rows.findIndex(({task}) => task.id === targetId);
  if (from < 0 || to < 0 || Planner.todoDone(rows[from].task) !== Planner.todoDone(rows[to].task)) return;
  const order = rows.map(({task}) => task.id);
  order.splice(to, 0, order.splice(from, 1)[0]);
  const previous = state.settings.todoOrder, previousSort = state.settings.todoSort;
  state.settings.todoOrder = order;
  state.settings.todoSort = 'custom';
  if (!save()) { state.settings.todoOrder = previous; state.settings.todoSort=previousSort; return; }
  render();
  if (focusGrip) [...document.querySelectorAll('[data-todo-grip]')].find(grip => grip.dataset.todoGrip === id)?.focus({preventScroll:true});
}

function bindTodos() {
  document.querySelectorAll('[data-calendar-pane]').forEach(button => {
    button.onclick = () => { calendarPane = button.dataset.calendarPane; render(); };
  });
  document.querySelectorAll('[data-todo-check]').forEach(input => {
    input.onchange = () => changeTodoCheck(input);
  });
  const sort = $('#todo-sort');
  if (sort) sort.onchange = () => {
    const previous = state.settings.todoSort;
    state.settings.todoSort = sort.value;
    if (!save()) state.settings.todoSort = previous;
    render();
  };
  const list = $('#todo-list');
  if (list) bindTodoDrag(list, sort?.value === 'custom');
}

let cancelTodoDrag = () => {};

function bindTodoDrag(list, wholeRow) {
  let drag, suppressClick = false;

  function finish(commit) {
    if (!drag) return;
    const {row, id, originalRows, originalIndex, ghost, pointerId, touch} = drag;
    const nextIndex = [...list.children].indexOf(row);
    clearTimeout(drag.hold);
    cancelAnimationFrame(drag.frame);
    drag = null;
    if (!touch && list.hasPointerCapture(pointerId)) list.releasePointerCapture(pointerId);
    if (!ghost) return;
    ghost.remove();
    list.classList.remove('todo-reordering');
    row.classList.remove('todo-placeholder');
    list.insertBefore(row, originalRows[originalIndex + 1] || null);
    if (commit && nextIndex !== originalIndex) reorderTodo(id, originalRows[nextIndex].dataset.todoRow);
  }

  function place() {
    const {row, ghost, x, y, rect, startX, startY} = drag;
    ghost.style.transform = `translate3d(${x - startX}px, ${y - startY}px, 0) scale(1.025)`;
    const center = y - startY + rect.top + rect.height / 2;
    const siblings = [...list.children].filter(card => card !== row
      && card.classList.contains('todo-done') === row.classList.contains('todo-done'));
    const before = siblings.find(card => {
      const bounds = card.getBoundingClientRect();
      return center < bounds.top + bounds.height / 2;
    });
    if (before) {
      if (row.nextElementSibling !== before) list.insertBefore(row, before);
    } else if (siblings.length && siblings.at(-1).nextElementSibling !== row) {
      siblings.at(-1).after(row);
    }
  }

  function autoScroll() {
    if (!drag?.ghost) return;
    const top = Math.max(16, document.querySelector('.app > header')?.getBoundingClientRect().bottom || 0);
    const nav = $('#bottom-nav');
    const bottom = nav?.offsetHeight ? nav.getBoundingClientRect().top : innerHeight;
    const delta = drag.y < top + 72 ? -Math.min(18, (top + 72 - drag.y) / 5)
      : drag.y > bottom - 72 ? Math.min(18, (drag.y - bottom + 72) / 5) : 0;
    if (delta) {
      window.scrollBy(0, delta);
      place();
    }
    drag.frame = requestAnimationFrame(autoScroll);
  }

  function begin(event, x, y, pointerId, touch) {
    const row = rowOf(event);
    const grip = event.target.closest('[data-todo-grip]');
    if (!row || drag || (!wholeRow && !grip)) return;
    suppressClick = false;
    const originalRows = [...list.children];
    drag = {row, id:row.dataset.todoRow, originalRows, originalIndex:originalRows.indexOf(row),
      x, y, startX:x, startY:y, pointerId, touch};
    const lift = () => {
      const rect = row.getBoundingClientRect();
      const ghost = row.cloneNode(true);
      ghost.classList.add('todo-lifted');
      delete ghost.dataset.todoRow;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      Object.assign(ghost.style, {left:`${rect.left}px`, top:`${rect.top}px`, width:`${rect.width}px`});
      document.body.append(ghost);
      Object.assign(drag, {rect, ghost});
      suppressClick = true;
      row.classList.add('todo-placeholder');
      list.classList.add('todo-reordering');
      if (!touch) list.setPointerCapture(pointerId);
      place();
      drag.frame = requestAnimationFrame(autoScroll);
    };
    if (grip && !wholeRow) lift();
    else drag.hold = setTimeout(lift, 360);
  }

  function move(x, y, event) {
    drag.x = x;
    drag.y = y;
    if (drag.ghost) {
      if (event.cancelable) event.preventDefault();
      place();
    } else if (Math.hypot(x - drag.startX, y - drag.startY) > 8) {
      finish(false);
    }
  }

  const rowOf = event => event.target.closest('[data-todo-row]');
  list.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return;
    begin(event, event.clientX, event.clientY, event.pointerId, false);
  });
  list.addEventListener('pointermove', event => {
    if (drag && !drag.touch && drag.pointerId === event.pointerId) move(event.clientX, event.clientY, event);
  });
  list.addEventListener('pointerleave', () => {
    if (drag && !drag.touch && !drag.ghost) finish(false);
  });
  list.addEventListener('pointerup', event => {
    if (drag && !drag.touch && drag.pointerId === event.pointerId) {
      if (drag.ghost) move(event.clientX, event.clientY, event);
      finish(true);
    }
  });
  for (const type of ['pointercancel', 'lostpointercapture']) list.addEventListener(type, event => {
    if (drag && !drag.touch && drag.pointerId === event.pointerId) finish(false);
  });
  list.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) { finish(false); return; }
    const touch = event.changedTouches[0];
    begin(event, touch.clientX, touch.clientY, touch.identifier, true);
  }, {passive:true});
  list.addEventListener('touchmove', event => {
    if (!drag?.touch) return;
    const touch = [...event.changedTouches].find(item => item.identifier === drag.pointerId);
    if (touch) move(touch.clientX, touch.clientY, event);
  }, {passive:false});
  list.addEventListener('touchend', event => {
    if (!drag?.touch) return;
    const touch = [...event.changedTouches].find(item => item.identifier === drag.pointerId);
    if (!touch) return;
    if (drag.ghost) move(touch.clientX, touch.clientY, event);
    finish(true);
  }, {passive:false});
  list.addEventListener('touchcancel', () => finish(false));
  list.addEventListener('contextmenu', event => { if (rowOf(event)) event.preventDefault(); });
  list.addEventListener('click', event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    }
  }, true);
  list.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) { finish(false); return; }
    const grip = event.target.closest('[data-todo-grip]');
    if (!grip || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const row = rowOf(event);
    const target = event.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    if (target?.dataset.todoRow) reorderTodo(row.dataset.todoRow, target.dataset.todoRow, true);
  });
  cancelTodoDrag = () => finish(false);
}
