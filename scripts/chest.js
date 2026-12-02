// Chest game, based on the structure of Lab 6 (magic.js):
// consts at the top, game state, small helper functions, then click listeners.

// ---- page elements ----
const chest = document.querySelector("#chest");

// ---- preset states ----
const ITEM_PICS = [
    "pictures/Sprite_Locator.png",
    "pictures/Portable_Extractor.png",
    "pictures/Extraction_Accelerator.png"
];
const TOKEN_PIC = "pictures/Fortnite_Pirate_Shop_Token.png";
const NEXT_PAGE = "a";            // a.md
const ITEM_SIZE = 80;             // px
const TOKEN_SIZE = 110;           // px

// ---- game logic states ----
const CLICKS_NEEDED = 5;          // the 5th click pops out the token
const SHAKE_TIME = 5000;          // ms the chest shakes and glows before the token pops (change this one number)
const REDIRECT_DELAY = 1000;      // ms to admire the token before leaving
let clicks = 0;
let finished = false;             // 5th click happened, so ignore more clicks
let tokenOut = false;             // the token has popped out, so we can leave once it lands
let bag = [];                     // items left to hand out before any repeat

// ---- physics states ----
const GRAVITY = 2200;             // px / s^2, pulls everything down
const BOUNCE = 0.5;               // how much speed is kept after hitting a wall or floor
const FRICTION = 8;               // how fast sliding and spinning slow down on the floor
let loot = [];                    // everything that has popped out of the chest
let lastTime = 0;
let loopId = null;

// Load the pictures early so nothing pops in late (one of them is a big file).
[...ITEM_PICS, TOKEN_PIC].forEach((src) => {
    new Image().src = src;
});

/**
 * Random number between min and max.
 */
function random(min, max) {
    return min + Math.random() * (max - min);
}

/**
 * Picks the next item. Deals from a shuffled bag so all three items
 * show up before any of them repeats.
 * @returns {string} picture path
 */
function nextItem() {
    if (bag.length === 0) {
        bag = [...ITEM_PICS].sort(() => Math.random() - 0.5);
    }
    return bag.pop();
}

/**
 * Creates a picture at the chest and launches it up and sideways.
 * Gravity does the rest.
 * @param {string} src picture to launch
 * @param {number} size width and height in px
 */
function popOut(src, size) {
    const box = chest.getBoundingClientRect();

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.className = "loot";
    img.style.width = size + "px";
    img.style.height = size + "px";
    document.body.appendChild(img);

    loot.push({
        img: img,
        size: size,
        x: box.left + box.width / 2 - size / 2,
        y: box.top + box.height * 0.3 - size / 2,
        vx: random(-350, 350),    // sideways speed
        vy: random(-1050, -750),  // negative = up
        angle: 0,
        spin: random(-360, 360)   // degrees per second
    });

    startLoop();
}

/**
 * Starts the animation loop if it is not already running.
 */
function startLoop() {
    if (loopId === null) {
        lastTime = performance.now();
        loopId = requestAnimationFrame(step);
    }
}

/**
 * One frame of physics: gravity, walls, floor, then draw.
 * Stops by itself once everything has come to rest.
 */
function step(now) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 30);
    lastTime = now;
    const floor = window.innerHeight;
    const rightWall = window.innerWidth;
    let allResting = true;

    for (const t of loot) {
        t.vy += GRAVITY * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.angle += t.spin * dt;

        // side walls
        if (t.x < 0) {
            t.x = 0;
            t.vx = Math.abs(t.vx) * BOUNCE;
        } else if (t.x + t.size > rightWall) {
            t.x = rightWall - t.size;
            t.vx = -Math.abs(t.vx) * BOUNCE;
        }

        // floor
        if (t.y + t.size >= floor) {
            t.y = floor - t.size;
            if (t.vy > 120) {
                t.vy *= -BOUNCE;       // bounce
                t.vx *= 0.8;
                t.spin *= 0.6;
            } else {
                t.vy = 0;              // too slow to bounce, so it rests
                t.vx -= t.vx * Math.min(FRICTION * dt, 1);
                t.spin -= t.spin * Math.min(FRICTION * dt, 1);
                if (Math.abs(t.vx) < 5) t.vx = 0;
                if (Math.abs(t.spin) < 2) t.spin = 0;
            }
        }

        if (t.vy !== 0 || t.vx !== 0 || t.spin !== 0) {
            allResting = false;
        }

        t.img.style.transform =
            `translate(${t.x}px, ${t.y}px) rotate(${t.angle}deg)`;
    }

    if (allResting) {
        loopId = null;
        if (tokenOut) {
            setTimeout(() => {
                window.location.href = NEXT_PAGE;
            }, REDIRECT_DELAY);
        }
    } else {
        loopId = requestAnimationFrame(step);
    }
}

/**
 * Little squash-and-stretch on the chest whenever it is clicked.
 */
function wiggleChest() {
    chest.animate(
        [
            { transform: "scale(1, 1)" },
            { transform: "scale(1.15, 0.85)" },
            { transform: "scale(0.95, 1.08)" },
            { transform: "scale(1, 1)" }
        ],
        { duration: 300, iterations: 1, easing: "ease-out" }
    );
}

/**
 * The big finish: for SHAKE_TIME the chest shakes harder and glows brighter,
 * then the token pops out.
 */
function shakeThenPopToken() {
    // CSS handles the glow; hand it the same length as the shake
    chest.style.setProperty("--charge-time", SHAKE_TIME + "ms");
    chest.classList.add("charging");

    // shake keyframes: swing left and right, getting bigger each time
    const swings = Math.round(SHAKE_TIME / 60);
    const frames = [];
    for (let i = 0; i <= swings; i++) {
        const power = i / swings;                 // 0 at the start, 1 at the end
        const dir = i % 2 === 0 ? 1 : -1;
        frames.push({
            transform: `translate(${dir * (2 + 8 * power)}px, 0) rotate(${dir * (1 + 7 * power)}deg)`
        });
    }
    frames.push({ transform: "translate(0, 0) rotate(0deg)" });
    chest.animate(frames, { duration: SHAKE_TIME, easing: "linear" });

    setTimeout(() => {
        chest.classList.remove("charging");
        tokenOut = true;
        popOut(TOKEN_PIC, TOKEN_SIZE);
    }, SHAKE_TIME);
}

document.addEventListener("DOMContentLoaded", function () {
    chest.addEventListener("click", () => {
        if (finished) return;

        clicks++;

        if (clicks >= CLICKS_NEEDED) {
            finished = true;                  // ignore any more clicks
            shakeThenPopToken();
        } else {
            wiggleChest();
            popOut(nextItem(), ITEM_SIZE);
        }
    });
});
