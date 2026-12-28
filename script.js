const stage = document.getElementById("stage");
const aim = document.getElementById("aim");
const muzzle = document.getElementById("muzzle");
const impactLayer = document.getElementById("impact-layer");
const ammoCurrent = document.getElementById("ammo-current");
const ammoReserve = document.getElementById("ammo-reserve");
const healthValue = document.getElementById("health-value");
const healthBar = document.querySelector(".health-track i");
const hostileCount = document.getElementById("hostile-count");
const toast = document.getElementById("toast");
const endCard = document.getElementById("end-card");
const endKicker = document.getElementById("end-kicker");
const endTitle = document.getElementById("end-title");
const reloadButton = document.getElementById("reload");

const initialTargets = [
  { name: "Scrap-masked raider", x: 0.275, y: 0.49, width: 0.085 },
  { name: "Toy-soldier enforcer", x: 0.775, y: 0.49, width: 0.09 },
];

let targets = [];
let ammo = 6;
let reserve = 24;
let health = 97;
let locked = false;
let reloading = false;
let reloadId = null;
let toastId = null;
let muzzleId = null;

function showToast(message, duration = 1800) {
  toast.textContent = message;
  toast.classList.remove("quiet");
  clearTimeout(toastId);
  toastId = setTimeout(() => toast.classList.add("quiet"), duration);
}

function updateHud() {
  ammoCurrent.textContent = ammo;
  ammoReserve.textContent = reserve;
  healthValue.textContent = `${health}%`;
  healthBar.style.width = `${health}%`;
  healthBar.style.filter = health < 40 ? "hue-rotate(95deg) saturate(1.7)" : "";
  hostileCount.textContent = targets.filter((target) => !target.down).length
    ? `${targets.filter((target) => !target.down).length} HOSTILES REMAINING`
    : "STREET CLEARED";
  reloadButton.disabled = reloading || reserve === 0 || ammo === 6 || locked;
}

function pointerPosition(event) {
  const rect = stage.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
    width: rect.width,
    height: rect.height,
  };
}

function moveAim(event) {
  const pointer = pointerPosition(event);
  aim.style.left = `${pointer.x * 100}%`;
  aim.style.top = `${pointer.y * 100}%`;
  aim.classList.add("visible");
}

function triggerMuzzle() {
  muzzle.classList.remove("fire");
  void muzzle.offsetWidth;
  muzzle.classList.add("fire");
  clearTimeout(muzzleId);
  muzzleId = setTimeout(() => muzzle.classList.remove("fire"), 240);
}

function showImpact(x, y, message) {
  const impact = document.createElement("div");
  impact.className = "impact";
  impact.style.left = `${x * 100}%`;
  impact.style.top = `${y * 100}%`;
  impact.textContent = message;
  impactLayer.appendChild(impact);
  impact.addEventListener("animationend", () => impact.remove(), { once: true });
}

function showDefeated(target) {
  const defeated = document.createElement("div");
  defeated.className = "defeated";
  defeated.style.left = `${target.x * 100}%`;
  defeated.style.top = `${target.y * 100}%`;
  defeated.style.width = `${target.width * 100}%`;
  defeated.innerHTML = "<strong>DOWN!</strong><span>HOSTILE NEUTRALIZED</span>";
  impactLayer.appendChild(defeated);
}

function shoot(event) {
  if (locked || reloading || event.button !== 0 || event.target.closest("button")) return;
  if (ammo === 0) {
    showToast(reserve > 0 ? "DRY! PRESS R TO RELOAD" : "OUT OF SHELLS", 1300);
    return;
  }

  const pointer = pointerPosition(event);
  ammo--;
  triggerMuzzle();

  let targetHit = null;
  let nearestDistance = Infinity;
  for (const target of targets) {
    if (target.down) continue;
    const dx = (pointer.x - target.x) * pointer.width;
    const dy = (pointer.y - target.y) * pointer.height;
    const distance = Math.hypot(dx, dy);
    const hitRadius = Math.max(34, pointer.width * target.width * 0.57);
    if (distance <= hitRadius && distance < nearestDistance) {
      targetHit = target;
      nearestDistance = distance;
    }
  }

  if (targetHit) {
    targetHit.down = true;
    showImpact(targetHit.x, targetHit.y, "KA-POW!");
    showDefeated(targetHit);
    document.getElementById("dialogue").textContent =
      targets.some((target) => !target.down)
        ? "One less problem, Corporal. Statistically, that is progress."
        : "Impressive work, Corporal. I will revise your chances upward. Slightly.";
    document.getElementById("subtitle").classList.add("visible");
    if (targets.every((target) => target.down)) {
      finishMission(true);
    } else {
      showToast("HOSTILE DOWN", 1200);
    }
  } else {
    showImpact(pointer.x, pointer.y, "BLAM!");
    health = Math.max(0, health - 8);
    document.getElementById("dialogue").textContent =
      "A little to the left, Corporal. My calculations remain unimpressed.";
    document.getElementById("subtitle").classList.add("visible");
    if (health === 0) finishMission(false);
    else showToast("MISSED! KEEP YOUR AIM STEADY", 1300);
  }

  updateHud();
}

function reload() {
  if (locked || reloading || ammo === 6 || reserve === 0) return;
  reloading = true;
  updateHud();
  showToast("RELOADING…", 900);
  reloadId = setTimeout(() => {
    const loaded = Math.min(6 - ammo, reserve);
    ammo += loaded;
    reserve -= loaded;
    reloading = false;
    reloadId = null;
    updateHud();
    showToast("BACK IN ACTION", 1100);
  }, 650);
}

function finishMission(won) {
  locked = true;
  endKicker.textContent = won ? "MISSION COMPLETE" : "MISSION FAILED";
  endTitle.textContent = won ? "STREET CLEARED" : "DOWN, CORPORAL";
  endCard.hidden = false;
  showToast(won ? "ALL HOSTILES NEUTRALIZED" : "THE CHANCELLOR WAS RIGHT…", 4000);
  updateHud();
}

function restart() {
  clearTimeout(reloadId);
  clearTimeout(toastId);
  clearTimeout(muzzleId);
  reloadId = null;
  toastId = null;
  muzzleId = null;
  targets = initialTargets.map((target) => ({ ...target, down: false }));
  ammo = 6;
  reserve = 24;
  health = 97;
  locked = false;
  reloading = false;
  impactLayer.replaceChildren();
  endCard.hidden = true;
  muzzle.classList.remove("fire");
  aim.classList.remove("visible");
  document.getElementById("subtitle").classList.remove("visible");
  document.getElementById("dialogue").textContent =
    "Hello, Corporal. I have calculated your chances of survival. I rounded them down to zero. It seemed polite.";
  updateHud();
  showToast("CLICK TO FIRE · R TO RELOAD", 3000);
}

stage.addEventListener("pointermove", moveAim);
stage.addEventListener("pointerleave", () => aim.classList.remove("visible"));
stage.addEventListener("pointerdown", shoot);
stage.addEventListener("contextmenu", (event) => event.preventDefault());
document.getElementById("restart").addEventListener("click", restart);
document.getElementById("play-again").addEventListener("click", restart);
reloadButton.addEventListener("click", reload);

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r") reload();
});

restart();
