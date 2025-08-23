document.addEventListener('DOMContentLoaded', () => {
    const summonBtn = document.getElementById('summonBtn');
    let buddyCount = 0;

    const createBuddy = () => {
        buddyCount++;
        const buddy = document.createElement('div');
        buddy.classList.add('buddy');
        buddy.id = `buddy-${buddyCount}`;
        // CHANGED: Match new buddy size
        buddy.style.left = `${Math.random() * (window.innerWidth - 140)}px`;
        buddy.style.top = '-140px';
        buddy.style.backgroundImage = 'url(assets/shime4.png)';
        document.body.appendChild(buddy);

        // --- Dropdown Menu Setup ---
        // CHANGED: The dropdown is created but NOT attached to the buddy
        const dropdown = document.createElement('div');
        dropdown.classList.add('dropdown-menu');
        document.body.appendChild(dropdown); // Appended to body to be independent

        // State variables
        let isDragging = false, isFalling = true, isActionInProgress = false;
        let velocityX = 0, velocityY = 0;
        const gravity = 0.5;
        let animationInterval = null, didDrag = false;

        // --- Command Functions ---
        const walk = (direction) => {
            const frames = ['shime2.png', 'shime3.png'];
            setAnimation(frames, 300, direction === 'right', () => walk(direction));
            let walkInterval = setInterval(() => {
                if(isDragging || !isActionInProgress) { clearInterval(walkInterval); return; }
                let newLeft = buddy.offsetLeft + (direction === 'left' ? -5 : 5);
                if (newLeft < 0 || newLeft > window.innerWidth - buddy.offsetWidth) {
                    clearInterval(walkInterval); stopAnimation();
                } else { buddy.style.left = `${newLeft}px`; }
            }, 100);
        };
        const sit = () => { isActionInProgress = true; buddy.style.backgroundImage = `url(assets/${Math.random() > 0.5 ? 'shime11.png' : 'shime30.png'})`; };
        const playWithToy = () => setAnimation(['shime15.png', 'shime16.png', 'shime17.png'], 400);
        const think = () => setAnimation(['shime27.png', 'shime28.png', 'shime29.png'], 500);
        const readNewspaper = () => setAnimation(['shime31.png', 'shime32.png', 'shime33.png'], 600);
        const chaseMouse = () => { isActionInProgress = true; const followMouse = (e) => { const buddyX = buddy.offsetLeft + buddy.offsetWidth / 2; buddy.style.transform = e.clientX < buddyX ? 'scaleX(1)' : 'scaleX(-1)'; buddy.style.backgroundImage = 'url(assets/shime26.png)'; }; document.addEventListener('mousemove', followMouse); setTimeout(() => { document.removeEventListener('mousemove', followMouse); stopAnimation(); }, 10000); };
        const summonAnother = () => { setAnimation(['shime38.png', 'shime39.png', 'shime40.png', 'shime41.png'], 500, false, () => { stopAnimation(); createBuddy(); }); };
        const exitScreen = () => {
            buddy.remove();
            dropdown.remove(); // CHANGED: Also remove the associated dropdown
        };
        const setMode = (mode) => alert(`Mode set to: ${mode}`);

        const commands = {
            'Walk Left': () => walk('left'), 'Walk Right': () => walk('right'), 'Sit': sit, 'Play': playWithToy,
            'Think': think, 'Read': readNewspaper, 'Chase Mouse': chaseMouse, 'Summon Another': summonAnother,
            'Exit': exitScreen, '---': null, 'Auto Mode': () => setMode('auto'), 'Auto+ Mode': () => setMode('auto+'),
            'Manual Mode': () => setMode('manual'),
        };

        for (const [label, action] of Object.entries(commands)) {
            if (action) {
                const button = document.createElement('button');
                button.innerText = label;
                button.onclick = (e) => { e.stopPropagation(); if (!isActionInProgress) action(); dropdown.style.display = 'none'; };
                dropdown.appendChild(button);
            } else { dropdown.appendChild(document.createElement('hr')); }
        }

        // --- Core Animation and Physics Engine ---
        const setAnimation = (frames, interval, mirror = false, onComplete = null) => {
            clearInterval(animationInterval); isActionInProgress = true; let currentFrame = 0;
            buddy.style.transform = mirror ? 'scaleX(-1)' : 'scaleX(1)';
            animationInterval = setInterval(() => {
                buddy.style.backgroundImage = `url(assets/${frames[currentFrame]})`;
                currentFrame = (currentFrame + 1) % frames.length;
                if (currentFrame === 0 && !onComplete) { // If not a looping animation, stop
                    clearInterval(animationInterval); isActionInProgress = false; buddy.style.backgroundImage = 'url(assets/shime1.png)';
                } else if (currentFrame === 0 && onComplete) {
                    onComplete(); // Handle looping logic
                }
            }, interval);
        };
        const stopAnimation = () => { clearInterval(animationInterval); animationInterval = null; isActionInProgress = false; buddy.style.backgroundImage = 'url(assets/shime1.png)'; buddy.style.transform = 'scaleX(1)'; };
        const physicsLoop = () => {
            if (isFalling && !isDragging) {
                velocityY += gravity; let newTop = buddy.offsetTop + velocityY; let newLeft = buddy.offsetLeft + velocityX;
                velocityX *= 0.98;
                if (newTop >= window.innerHeight - buddy.offsetHeight) {
                    newTop = window.innerHeight - buddy.offsetHeight; isFalling = false; velocityY = 0;
                    if (Math.abs(velocityX) < 1) velocityX = 0; land();
                }
                if (newLeft <= 0 || newLeft >= window.innerWidth - buddy.offsetWidth) {
                    velocityX *= -0.8; newLeft = newLeft <= 0 ? 0 : window.innerWidth - buddy.offsetWidth;
                }
                buddy.style.top = `${newTop}px`; buddy.style.left = `${newLeft}px`;
            }
            requestAnimationFrame(physicsLoop);
        };
        const land = () => {
            isActionInProgress = true; buddy.style.backgroundImage = 'url(assets/shime18.png)';
            setTimeout(() => {
                buddy.style.backgroundImage = 'url(assets/shime19.png)';
                setTimeout(() => { stopAnimation(); }, 500);
            }, 300);
        };

        // --- Event Handlers ---
        buddy.onmousedown = (e) => {
            if (e.button !== 0) return;
            e.preventDefault(); didDrag = false; stopAnimation(); isDragging = true; isFalling = false;
            buddy.style.cursor = 'grabbing';
            let lastMouseX = e.clientX, lastMouseY = e.clientY;
            document.onmousemove = (e) => {
                if (!isDragging) return;
                let dx = e.clientX - lastMouseX, dy = e.clientY - lastMouseY;
                if (Math.abs(dx) > 5 || Math.abs(dy) > 5) { didDrag = true; }
                buddy.style.left = `${buddy.offsetLeft + dx}px`; buddy.style.top = `${buddy.offsetTop + dy}px`;
                velocityX = dx * 1.5; velocityY = dy * 1.5;
                const speed = Math.sqrt(dx*dx + dy*dy);
                let frame = (speed < 10) ? 'shime5.png' : (speed < 25) ? 'shime7.png' : 'shime9.png';
                buddy.style.backgroundImage = `url(assets/${frame})`;
                buddy.style.transform = dx < 0 ? 'scaleX(1)' : 'scaleX(-1)';
                lastMouseX = e.clientX; lastMouseY = e.clientY;
            };
            document.onmouseup = () => {
                isDragging = false; isFalling = true; buddy.style.cursor = 'grab';
                document.onmousemove = null; document.onmouseup = null;
                buddy.style.backgroundImage = 'url(assets/shime4.png)';
            };
        };

        buddy.oncontextmenu = (e) => {
            e.preventDefault(); e.stopPropagation();
            if (isDragging) return;
            // CHANGED: Calculate position relative to buddy's viewport location
            const buddyRect = buddy.getBoundingClientRect();
            dropdown.style.left = `${buddyRect.left + (buddyRect.width / 2)}px`;
            dropdown.style.top = `${buddyRect.top}px`;
            dropdown.style.display = 'flex';
        };

        buddy.onclick = (e) => {
            if (!didDrag) {
                stopAnimation(); isFalling = true; velocityY = -10;
                velocityX = (Math.random() - 0.5) * 5;
                buddy.style.backgroundImage = 'url(assets/shime4.png)';
            }
        };

        document.addEventListener('mousedown', (e) => {
            // CHANGED: Also check if the click is outside the dropdown
            if (!buddy.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.style.display = 'none';
            }
        });

        physicsLoop();
    };

    summonBtn.addEventListener('click', createBuddy);
});