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
const TOKEN_SIZE = 100;           // px

// ---- game logic states ----
const CLICKS_NEEDED = 5;          
const SHAKE_TIME = 3000; 
const REDIRECT_DELAY = 2000; 
let clicks = 0;
let finished = false;           
let tokenOut = false;    
let bag = [];                   

// ---- physics states ----
const GRAVITY = 2200;            
const BOUNCE = 0.5;             
const FRICTION = 8; 
let loot = [];
let lastTime = 0;
let loopId = null;


[...ITEM_PICS, TOKEN_PIC].forEach((src) => {
    new Image().src = src;
});

function random(min, max) {
    return min + Math.random() * (max - min);
}

function nextItem() {
    if (bag.length === 0) {
        bag = [...ITEM_PICS].sort(() => Math.random() - 0.5);
    }
    return bag.pop();
}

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
        vx: random(-350, 350),    
        vy: random(-1050, -750),  
        angle: 0,
        spin: random(-360, 360)  
    });

    startLoop();
}

function startLoop() {
    if (loopId === null) {
        lastTime = performance.now();
        loopId = requestAnimationFrame(step);
    }
}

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
                t.vy *= -BOUNCE;       
                t.vx *= 0.8;
                t.spin *= 0.6;
            } else {
                t.vy = 0;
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

function shakeThenPopToken() {
    chest.style.setProperty("--charge-time", SHAKE_TIME + "ms");
    chest.classList.add("charging");

    const swings = Math.round(SHAKE_TIME / 60);
    const frames = [];
    for (let i = 0; i <= swings; i++) {
        const power = i / swings; 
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
            finished = true;     
            shakeThenPopToken();
        } else {
            wiggleChest();
            popOut(nextItem(), ITEM_SIZE);
        }
    });
});
