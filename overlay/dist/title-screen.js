'use strict';

{
 const loading = document.getElementById('loadingScreen');
 const loadingDuration = 1000;
 const loadingMessage = document.getElementById('loadingMessage');
 const retryLoading = document.getElementById('retryLoading');

 const decodedImages = new WeakSet();
 window.prepareLeafImages = (surface, images) => {
  const pending = images.filter(image => !decodedImages.has(image) || !image.complete || !image.naturalWidth);
  if (pending.length) window.startLeafLoading(surface, null, pending, 0);
 };

 window.startLeafLoading = (surface, next, images = [], minimumMs = loadingDuration) => {
  if (window.leafLoading) return;
  const wasInert = surface.inert;
  const focused = document.activeElement;
  window.leafLoading = true;
  surface.inert = true;
  loading.hidden = false;

  retryLoading.hidden = true;
  loadingMessage.textContent = '불러오는 중';

  const finish = () => {
   retryLoading.onclick = null;
   surface.inert = wasInert;
   try {
    if (next) next();
   } catch (error) {
    console.error('Game scene initialization failed', error);
    loadingMessage.textContent = '게임 화면을 열지 못했어요. 다시 불러와 주세요.';
    retryLoading.hidden = false;
    retryLoading.onclick = () => window.location.reload();
    retryLoading.focus();
    return;
   }
   loading.hidden = true;
   window.leafLoading = false;
   if (!next && focused && surface.contains(focused)) focused.focus();
  };

  if (!images.length) {
   window.setTimeout(finish, loadingDuration);
   return;
  }

  let pending;

  async function waitForScene() {
   const waiting = new Set(images);
   pending = waiting;
   retryLoading.hidden = true;
   loadingMessage.textContent = '불러오는 중';
   let deadline;
   try {
    let expire;
    const limit = new Promise((_, reject) => { expire = () => reject(new Error('Scene loading stalled')); });
    const resetDeadline = () => {
     window.clearTimeout(deadline);
     deadline = window.setTimeout(expire, 15000);
    };
    resetDeadline();
    const ready = Promise.all(images.map(async image => {
     if (!decodedImages.has(image) || !image.complete || !image.naturalWidth) await image.decode();
     if (!image.complete || !image.naturalWidth) throw new Error('Scene image unavailable');
     decodedImages.add(image);
     waiting.delete(image);
     if (waiting.size) resetDeadline();
    }));
    const minimum = new Promise(resolve => window.setTimeout(resolve, minimumMs));
    await Promise.race([Promise.all([minimum, ready]), limit]);
    finish();
   } catch {
    loadingMessage.textContent = '그래픽을 불러오지 못했어요.';
    retryLoading.hidden = false;
    retryLoading.focus();
   } finally {
    window.clearTimeout(deadline);
   }
  }

  retryLoading.onclick = () => {
   for (const image of pending) {
    const url = new URL(image.src);
    url.searchParams.set('retry', Date.now());
    image.src = url.href;
   }
   void waitForScene();
  };
  void waitForScene();
 };

 const titleScreen = document.getElementById('titleScreen');
 const titleStart = document.getElementById('titleStart');
 const characterSelect = document.getElementById('characterSelect');
 const musicButton = document.getElementById('titleMusic');

 function updateMusicButton() {
  const playing = leafSound.musicPlaying();
  musicButton.textContent = playing ? '음악 끄기' : '음악 재생';
  musicButton.setAttribute('aria-pressed', String(playing));
 }

 function playDefaultTitleMusic() {
  if (leafSound.musicEnabled()) leafSound.startTitle();
  updateMusicButton();
 }

 document.addEventListener('DOMContentLoaded', playDefaultTitleMusic, {once: true});
 document.addEventListener('leaf-audio-state', updateMusicButton);

 musicButton.addEventListener('click', () => {
  const enabled = !leafSound.musicPlaying();
  if (enabled) leafSound.startTitle();
  leafSound.setMusic(enabled);
  updateMusicButton();
 });

 for (const eventName of ['click', 'keydown']) {
  titleScreen.addEventListener(eventName, event => {
   if (musicButton.contains(event.target) || titleStart.contains(event.target)) return;
   if (!window.leafLoading && !leafSound.musicPlaying()) playDefaultTitleMusic();
  });
 }

 const slot = document.getElementById('characterSlot');
 const slotCanvas = document.getElementById('slotPreview');
 const slotContext = slotCanvas.getContext('2d');
 const nameInput = document.getElementById('newCharacterName');
 const create = document.getElementById('createCharacter');
 const cards = characterSelect.querySelectorAll('[data-gender]');
 const slotList = document.getElementById('slotList');
 const slotName = document.getElementById('slotName');
 let selectedGender = null;
 let newSlot = null;
 let previewButton;
 let previewIndex;
 let deletionIndex;
 const enterSlot = document.getElementById('enterSlot');
 const deleteSlot = document.getElementById('deleteSlot');
 const deleteDialog = document.getElementById('deleteSlotDialog');
 const deleteStatus = document.getElementById('slotDeleteStatus');

 deleteSlot.onclick = () => {
  const record = readCharacterSlot(previewIndex);
  if (!record) return;
  deletionIndex = previewIndex;
  document.getElementById('deleteSlotMessage').textContent =
   (record.custom.name || DEFAULT_CUSTOM.name) + ' 캐릭터와 진행도를 삭제할까요? 삭제하면 복구할 수 없어요.';
  deleteDialog.returnValue = 'cancel';
  deleteDialog.showModal();
 };

 deleteDialog.addEventListener('close', () => {
  if (deleteDialog.returnValue !== 'delete') return;
  const removed = deleteCharacterSlot(deletionIndex);
  if (removed) showSlot();
  deleteStatus.hidden = false;
  deleteStatus.textContent = removed ? '캐릭터를 삭제했어요.' : '캐릭터를 삭제하지 못했어요.';
 });


 function drawSlotPreview(save) {
  const currentPlayer = p;
  const currentAppearance = custom;
  try {
   p = {...DEFAULT_PLAYER, ...save.p};
   custom = {...DEFAULT_CUSTOM, ...save.custom};
   slotContext.clearRect(0, 0, slotCanvas.width, slotCanvas.height);
   slotContext.imageSmoothingEnabled = false;
   drawCharacterFront(slotContext, 180, 340, 1.8);
   return characterFrontImages();
  } finally {
   p = currentPlayer;
   custom = currentAppearance;
  }
 }

 function resumeSlot(index) {
  if (slot.hidden || window.leafLoading || !Number.isInteger(index) || !readCharacterSlot(index)) return;
  activateCharacterSlot(index);
  enterCharacter(slot);
 }
 enterSlot.onclick = () => resumeSlot(previewIndex);
 slotCanvas.ondblclick = () => resumeSlot(previewIndex);

 function previewSlot(button, save, index) {
  enterSlot.disabled = false;
  previewIndex = index;
  deleteSlot.disabled = false;
  deleteStatus.hidden = true;
  previewButton?.setAttribute('aria-pressed', 'false');
  previewButton = button;
  button.setAttribute('aria-pressed', 'true');
  slotName.textContent = save.custom.name || DEFAULT_CUSTOM.name;
  slotName.hidden = false;
  slotCanvas.hidden = false;
  const art = drawSlotPreview(save);
  Promise.allSettled(art.map(image => image.decode())).then(() => {
   if (!slot.hidden && previewButton === button) drawSlotPreview(save);
  });
 }

 function showSlot() {
  previewButton = null;
  previewIndex = null;
  enterSlot.disabled = true;
  deleteSlot.disabled = true;
  deleteStatus.hidden = true;
  slotName.hidden = true;
  slotCanvas.hidden = true;
  slotList.replaceChildren();
  for (let index = 0; index < CHARACTER_SLOT_COUNT; index++) {
   const saved = readCharacterSlot(index);
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'save-slot';
   if (saved) {
    const name = document.createElement('strong');
    const details = document.createElement('span');
    name.textContent = saved.custom.name || DEFAULT_CUSTOM.name;
    details.textContent = 'Lv. ' + saved.p.level + ' · ' + currentJobName(saved.p);
    button.append(name, details);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => {
     if (previewButton === button) resumeSlot(index);
     else previewSlot(button, saved, index);
    };
    button.ondblclick = () => resumeSlot(index);
   } else {
    button.classList.add('empty-slot');
    button.textContent = '새로 만들기';
    button.onclick = () => {
     newSlot = index;
     selectedGender = null;
     nameInput.value = '';
     create.disabled = true;
     for (const card of cards) card.setAttribute('aria-pressed', 'false');
     slot.hidden = true;
     characterSelect.hidden = false;
     document.getElementById('characterSelectTitle').focus();
    };
   }
   slotList.append(button);
  }
  slot.hidden = false;
  document.getElementById('slotTitle').focus();
 }

 window.showCharacterSlotsAfterReset = () => {
  document.getElementById('game').inert = true;
  leafSound.startTitle();
  showSlot();
 };

 window.returnToCharacterSlots = () => {
  if (!started || window.leafLoading) return;
  const game = document.getElementById('game');
  save();
  closeMenu();
  started = false;
  window.startLeafLoading(game, () => {
   game.inert = true;
   leafSound.startTitle();
   showSlot();
  });
 };

 titleStart.addEventListener('click', () => {
  playDefaultTitleMusic();
  window.startLeafLoading(titleScreen, () => {
   titleScreen.hidden = true;
   showSlot();
  });
 });

 document.getElementById('slotBack').onclick = () => {
  slot.hidden = true;
  titleScreen.hidden = false;
  titleStart.focus();
 };

 document.getElementById('characterSelectBack').onclick = () => {
  characterSelect.hidden = true;
  showSlot();
 };

 function playNewCharacterOpening(gender) {
  const panel = document.createElement('dialog');
  panel.id = 'leafOpening';
  panel.setAttribute('aria-label', '리틀리프 · 세계수의 마지막 잎새');
  panel.style.cssText = 'position:fixed;inset:0;margin:0;padding:0;border:0;max-width:none;max-height:none;width:100vw;height:100vh;background:#02050b;color:white;overflow:hidden';
  const film = document.createElement('video');
  film.playsInline = true;
  film.disablePictureInPicture = true;
  film.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;pointer-events:none';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.hidden = true;
  skip.style.cssText = 'position:absolute;right:3%;bottom:5%;height:auto;min-width:0;padding:10px 17px;color:#fff7df;background:#071a19d9;border:1px solid #c6d799aa;border-radius:8px;font:600 clamp(14px,1.25vw,20px) system-ui;cursor:pointer';
  const key = document.createElement('kbd');
  key.textContent = 'Enter';
  key.style.cssText = 'display:inline-block;padding:2px 8px;border:1px solid #d9e4b8;border-bottom-width:3px;border-radius:5px;color:#e2f5b2;font:inherit';
  skip.append(key,'  건너뛰기');
  panel.append(film,skip);
  document.body.append(panel);
  let done = false, timeout, frame;
  function finish() {
   if (done) return;
   done = true;
   clearTimeout(timeout);
   cancelAnimationFrame(frame);
   window.removeEventListener('keydown', onKey, true);
   film.onended = film.onerror = film.ontimeupdate = null;
   film.pause();
   film.removeAttribute('src');
   film.load();
   panel.close();
   panel.remove();
   enterCharacter(characterSelect);
  }
  function onKey(event) {
   if (event.key !== 'Enter' && event.code !== 'NumpadEnter') return;
   event.preventDefault();
   event.stopImmediatePropagation();
   if (!event.repeat && !event.isComposing && film.currentTime >= 10) finish();
  }
  function update() {
   if (done) return;
   skip.hidden = film.currentTime < 10;
   if (skip.hidden) frame = requestAnimationFrame(update);
  }
  function resetWatchdog() {
   clearTimeout(timeout);
   timeout = setTimeout(finish, 15000);
  }
  panel.oncancel = event => event.preventDefault();
  panel.oncontextmenu = event => event.preventDefault();
  skip.onclick = () => { if (film.currentTime >= 10) finish(); };
  window.addEventListener('keydown', onKey, true);
  film.onended = film.onerror = finish;
  film.ontimeupdate = resetWatchdog;
  panel.showModal();
  resetWatchdog();
  update();
  leafSound.startOpening(film);
  film.src = 'assets/opening/' + (gender === 'female' ? 'female' : 'male') + '.mp4';
  film.play().catch(() => {
   if (done) return;
   film.muted = true;
   film.play().catch(finish);
  });
 }

 function enterCharacter(surface) {
  leafSound.start();
  window.startLeafLoading(surface, () => {
   surface.hidden = true;
   document.getElementById('game').inert = false;
   leafSound.leaveTitle();
   startAdventure();
   draw();
   document.getElementById('world').focus();
  }, mapEntryImages(p.map));
 }

 for (const card of cards) {
  card.setAttribute('aria-pressed', 'false');
  card.onclick = () => {
   selectedGender = card.dataset.gender;
   for (const option of cards) option.setAttribute('aria-pressed', String(option === card));
   create.disabled = false;
   nameInput.focus();
  };
 }

 document.getElementById('characterNameForm').onsubmit = event => {
  event.preventDefault();
  if (newSlot === null || window.leafLoading || !selectedGender) return;
  const name = nameInput.value.trim();
  if (!name) {
   nameInput.value = '';
   nameInput.reportValidity();
   return;
  }
  if (readCharacterSlot(newSlot)) {
   characterSelect.hidden = true;
   showSlot();
   return;
  }
  activateCharacterSlot(newSlot);
  custom.gender = selectedGender;
  custom.style = selectedGender === 'female' ? 2 : 0;
  custom.name = name;
  newSlot = null;
  characterCreated = true;
  save();
  playNewCharacterOpening(selectedGender);
 };
}
