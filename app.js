// Desktop Buddy Application
class DesktopBuddy {
    constructor() {
        this.buddies = [];
        this.nextBuddyId = 1;
        this.currentDropdown = null;
        this.activeBuddy = null;
        this.mousePosition = { x: 0, y: 0 };
        this.animationFrame = null;
        this.elementHighlights = [];
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startMouseTracking();
        this.gameLoop();
    }

    setupEventListeners() {
        // Summon button
        document.getElementById('summon-buddy').addEventListener('click', () => {
            this.summonBuddy();
        });

        // Close dropdown
        document.getElementById('close-dropdown').addEventListener('click', () => {
            this.hideDropdown();
        });

        // Command buttons
        document.querySelectorAll('[data-command]').forEach(button => {
            button.addEventListener('click', (e) => {
                const command = e.target.getAttribute('data-command');
                this.executeCommand(command);
            });
        });

        // Click outside to close dropdown
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.dropdown') && !e.target.closest('.buddy')) {
                this.hideDropdown();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideDropdown();
                this.clearElementHighlights();
            }
        });
    }

    startMouseTracking() {
        document.addEventListener('mousemove', (e) => {
            this.mousePosition.x = e.clientX;
            this.mousePosition.y = e.clientY;
        });
    }

    summonBuddy() {
        const buddy = new Buddy(this.nextBuddyId++, this);
        this.buddies.push(buddy);
        buddy.summon();
    }

    removeBuddy(buddyId) {
        const index = this.buddies.findIndex(b => b.id === buddyId);
        if (index !== -1) {
            this.buddies[index].cleanup();
            this.buddies.splice(index, 1);
        }
        this.hideDropdown();
    }

    showDropdown(buddy, x, y) {
        this.hideDropdown();
        this.activeBuddy = buddy;
        
        const dropdown = document.getElementById('dropdown-menu');
        dropdown.classList.remove('hidden');
        
        // Position dropdown near buddy but keep it on screen
        const viewWidth = window.innerWidth;
        const viewHeight = window.innerHeight;
        
        let finalX = x + 60;
        let finalY = y;
        
        // Simple boundary checking without measuring dropdown first
        if (finalX + 280 > viewWidth) {
            finalX = x - 290;
        }
        if (finalY + 400 > viewHeight) {
            finalY = viewHeight - 410;
        }
        
        dropdown.style.left = `${Math.max(10, finalX)}px`;
        dropdown.style.top = `${Math.max(10, finalY)}px`;
        
        this.currentDropdown = dropdown;
    }

    hideDropdown() {
        if (this.currentDropdown) {
            this.currentDropdown.classList.add('hidden');
            this.currentDropdown = null;
            this.activeBuddy = null;
        }
        this.clearElementHighlights();
    }

    executeCommand(command) {
        if (!this.activeBuddy) return;
        
        const buddy = this.activeBuddy;
        this.hideDropdown();
        
        // Execute the command on the active buddy
        buddy.executeCommand(command);
    }

    highlightElements() {
        const testDivs = document.querySelectorAll('.test-div');
        testDivs.forEach(div => {
            div.classList.add('highlighted');
        });
        this.elementHighlights = Array.from(testDivs);
    }

    clearElementHighlights() {
        this.elementHighlights.forEach(element => {
            element.classList.remove('highlighted', 'element-selected');
        });
        this.elementHighlights = [];
    }

    gameLoop() {
        // Update all buddies
        this.buddies.forEach(buddy => {
            buddy.update();
        });
        
        this.animationFrame = requestAnimationFrame(() => this.gameLoop());
    }

    cleanup() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
        this.buddies.forEach(buddy => buddy.cleanup());
    }
}

class Buddy {
    constructor(id, app) {
        this.id = id;
        this.app = app;
        this.element = null;
        this.x = 0;
        this.y = 0;
        this.velX = 0;
        this.velY = 0;
        this.animation = 1; // Standing
        this.isAutoMode = false;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.currentAction = 'idle';
        this.actionTimer = 0;
        this.targetElement = null;
        this.isClimbing = false;
        this.climbDirection = 0;
        this.mouseFollowMode = null;
        this.lastAutoAction = 0;
        this.isFalling = false;
        this.hasLanded = false;
        
        this.createDOMElement();
        this.setupBuddyEvents();
    }

    createDOMElement() {
        this.element = document.createElement('div');
        this.element.className = 'buddy';
        this.element.textContent = this.animation;
        this.element.setAttribute('data-buddy-id', this.id);
        
        document.getElementById('buddies-container').appendChild(this.element);
    }

    setupBuddyEvents() {
        // Fixed click event with proper event handling
        this.element.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (!this.isDragging && !this.isFalling) {
                console.log('Buddy clicked, showing dropdown');
                this.app.showDropdown(this, this.x, this.y);
            }
        });

        // Fixed drag events
        this.element.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.startDrag(e);
        });

        // Global mouse events for dragging
        this.mouseMoveHandler = (e) => {
            if (this.isDragging) {
                this.drag(e);
            }
        };

        this.mouseUpHandler = () => {
            if (this.isDragging) {
                this.endDrag();
            }
        };

        document.addEventListener('mousemove', this.mouseMoveHandler);
        document.addEventListener('mouseup', this.mouseUpHandler);
    }

    summon() {
        // Start at random position at top of screen
        this.x = Math.random() * (window.innerWidth - 50);
        this.y = -50;
        this.velY = 0;
        this.isFalling = true;
        this.hasLanded = false;
        this.setAnimation(2); // Falling
        this.currentAction = 'falling';
        this.updatePosition();
        
        console.log('Buddy summoned at:', this.x, this.y);
    }

    setAnimation(animNumber) {
        this.animation = animNumber;
        this.element.textContent = animNumber;
        
        // Update visual state based on animation
        this.element.className = 'buddy';
        
        if (this.isAutoMode) {
            this.element.classList.add('auto-mode');
        }
        
        if (this.isDragging) {
            this.element.classList.add('dragging');
        }
        
        switch(animNumber) {
            case 2: // Falling
                this.element.classList.add('falling');
                break;
            case 9: // Running
                this.element.classList.add('running');
                break;
            case 11: // Climbing up
            case 12: // Climbing down
                this.element.classList.add('climbing');
                break;
            case 16: // Sleeping
                this.element.classList.add('sleeping');
                break;
            case 24: // Spinning head
                this.element.classList.add('spinning');
                break;
        }
    }

    startDrag(e) {
        console.log('Starting drag');
        this.isDragging = true;
        this.isFalling = false; // Stop falling when dragged
        this.dragOffset.x = e.clientX - this.x;
        this.dragOffset.y = e.clientY - this.y;
        this.setAnimation(14); // Being held
        this.currentAction = 'dragging';
        this.velX = 0;
        this.velY = 0;
        this.mouseFollowMode = null;
        this.element.classList.add('dragging');
        
        // Hide dropdown when dragging
        this.app.hideDropdown();
    }

    drag(e) {
        if (!this.isDragging) return;
        
        const newX = e.clientX - this.dragOffset.x;
        const newY = e.clientY - this.dragOffset.y;
        
        // Calculate velocity for throwing
        this.velX = (newX - this.x) * 0.3;
        this.velY = (newY - this.y) * 0.3;
        
        this.x = Math.max(0, Math.min(window.innerWidth - 50, newX));
        this.y = Math.max(0, Math.min(window.innerHeight - 50, newY));
        this.updatePosition();
    }

    endDrag() {
        console.log('Ending drag');
        this.isDragging = false;
        this.element.classList.remove('dragging');
        
        // Determine if thrown based on velocity
        const speed = Math.sqrt(this.velX * this.velX + this.velY * this.velY);
        
        if (speed > 5) {
            this.setAnimation(15); // Thrown
            this.currentAction = 'thrown';
            this.actionTimer = Date.now() + 1000;
        } else {
            this.setAnimation(1); // Standing
            this.currentAction = 'idle';
            this.velX = 0;
            this.velY = 0;
        }
    }

    executeCommand(command) {
        console.log('Executing command:', command);
        this.mouseFollowMode = null;
        this.actionTimer = Date.now() + 2000; // Most actions last 2 seconds
        
        switch(command) {
            case 'walk-left':
                this.walkTo('left');
                break;
            case 'walk-right':
                this.walkTo('right');
                break;
            case 'walk-center':
                this.walkTo('center');
                break;
            case 'walk-left-sit':
                this.walkTo('left', () => this.sit());
                break;
            case 'walk-right-sit':
                this.walkTo('right', () => this.sit());
                break;
            case 'run-floor':
                this.runAlongFloor();
                break;
            case 'crawl-floor':
                this.crawlAlongFloor();
                break;
            case 'jump-left-wall':
                this.jumpToWall('left');
                break;
            case 'jump-right-wall':
                this.jumpToWall('right');
                break;
            case 'stand-up':
                this.setAnimation(1);
                this.currentAction = 'idle';
                break;
            case 'sit-down':
                this.sit();
                break;
            case 'sit-dangling':
                this.setAnimation(6);
                this.currentAction = 'sitting';
                break;
            case 'lie-down':
                this.setAnimation(5);
                this.currentAction = 'lying';
                break;
            case 'climb-left':
                this.climbWall('left');
                break;
            case 'climb-right':
                this.climbWall('right');
                break;
            case 'climb-top':
                this.climbToTop();
                break;
            case 'climb-edge':
                this.climbEdge();
                break;
            case 'chase-mouse':
                this.mouseFollowMode = 'chase';
                this.setAnimation(23);
                this.actionTimer = Date.now() + 10000;
                break;
            case 'pin-mouse':
                this.mouseFollowMode = 'pin';
                this.setAnimation(14);
                this.actionTimer = Date.now() + 10000;
                break;
            case 'face-mouse':
                this.setAnimation(4);
                this.mouseFollowMode = 'face';
                this.actionTimer = Date.now() + 5000;
                break;
            case 'spin-head':
                this.setAnimation(24);
                this.currentAction = 'spinning';
                break;
            case 'poke':
                this.poke();
                break;
            case 'play':
                this.setAnimation(18);
                this.currentAction = 'playing';
                break;
            case 'sleep':
                this.setAnimation(16);
                this.currentAction = 'sleeping';
                this.actionTimer = Date.now() + 5000;
                break;
            case 'eat':
                this.setAnimation(17);
                this.currentAction = 'eating';
                break;
            case 'sneak-behind':
                this.sneakBehind();
                break;
            case 'throw-element':
                this.throwElement();
                break;
            case 'jump-to-element':
                this.jumpToElement();
                break;
            case 'voila':
                this.voila();
                break;
            case 'toggle-auto':
                this.toggleAutoMode();
                break;
            case 'remove':
                this.app.removeBuddy(this.id);
                break;
        }
    }

    walkTo(direction, callback = null) {
        this.setAnimation(direction === 'left' ? 7 : 8);
        this.currentAction = 'walking';
        
        let targetX;
        if (direction === 'left') {
            targetX = 50;
            this.velX = -2;
        } else if (direction === 'right') {
            targetX = window.innerWidth - 100;
            this.velX = 2;
        } else { // center
            targetX = window.innerWidth / 2 - 25;
            this.velX = this.x < targetX ? 2 : -2;
        }
        
        this.targetX = targetX;
        this.walkCallback = callback;
    }

    sit() {
        this.setAnimation(4);
        this.currentAction = 'sitting';
        this.velX = 0;
        this.velY = 0;
    }

    runAlongFloor() {
        this.setAnimation(9);
        this.currentAction = 'running';
        this.y = window.innerHeight - 130;
        this.velX = Math.random() > 0.5 ? 3 : -3;
        this.actionTimer = Date.now() + 3000;
    }

    crawlAlongFloor() {
        this.setAnimation(10);
        this.currentAction = 'crawling';
        this.y = window.innerHeight - 110;
        this.velX = Math.random() > 0.5 ? 1 : -1;
        this.actionTimer = Date.now() + 4000;
    }

    jumpToWall(side) {
        this.setAnimation(13);
        this.currentAction = 'jumping';
        
        const targetX = side === 'left' ? 25 : window.innerWidth - 75;
        const targetY = this.y - 100;
        
        this.velX = (targetX - this.x) * 0.1;
        this.velY = -5;
        this.actionTimer = Date.now() + 1000;
    }

    climbWall(side) {
        this.setAnimation(11);
        this.currentAction = 'climbing';
        this.isClimbing = true;
        this.climbDirection = -1; // Up
        
        this.x = side === 'left' ? 25 : window.innerWidth - 75;
        this.velX = 0;
        this.velY = -1;
        this.actionTimer = Date.now() + 5000;
    }

    climbToTop() {
        this.setAnimation(11);
        this.currentAction = 'climbing-to-top';
        this.isClimbing = true;
        this.velY = -2;
        this.actionTimer = Date.now() + 3000;
    }

    climbEdge() {
        this.y = 25;
        this.x = 50;
        this.setAnimation(11);
        this.currentAction = 'edge-climbing';
        this.velX = 1;
        this.velY = 0;
        this.actionTimer = Date.now() + 4000;
    }

    poke() {
        this.setAnimation(2); // Falling
        this.currentAction = 'falling';
        this.isFalling = true;
        this.velY = 2;
        this.actionTimer = Date.now() + 1000;
    }

    sneakBehind() {
        this.app.highlightElements();
        this.setAnimation(19);
        this.currentAction = 'selecting-element';
        
        // Auto-select first available div after 2 seconds
        setTimeout(() => {
            const divs = document.querySelectorAll('.test-div');
            if (divs.length > 0) {
                const targetDiv = divs[Math.floor(Math.random() * divs.length)];
                this.moveToElement(targetDiv, () => {
                    this.element.style.zIndex = '1000';
                    this.setAnimation(19);
                    this.currentAction = 'sneaking';
                });
            }
            this.app.clearElementHighlights();
        }, 2000);
    }

    throwElement() {
        this.app.highlightElements();
        this.currentAction = 'selecting-element';
        
        setTimeout(() => {
            const divs = document.querySelectorAll('.test-div');
            if (divs.length > 0) {
                const targetDiv = divs[Math.floor(Math.random() * divs.length)];
                this.moveToElement(targetDiv, () => {
                    // Throw animation
                    targetDiv.classList.add('element-throwing');
                    this.setAnimation(15);
                    
                    setTimeout(() => {
                        targetDiv.style.display = 'none';
                        setTimeout(() => {
                            targetDiv.style.display = 'flex';
                            targetDiv.classList.remove('element-throwing');
                        }, 3000);
                    }, 1000);
                });
            }
            this.app.clearElementHighlights();
        }, 2000);
    }

    jumpToElement() {
        this.app.highlightElements();
        this.currentAction = 'selecting-element';
        
        setTimeout(() => {
            const divs = document.querySelectorAll('.test-div');
            if (divs.length > 0) {
                const targetDiv = divs[Math.floor(Math.random() * divs.length)];
                const rect = targetDiv.getBoundingClientRect();
                
                this.setAnimation(13); // Jumping
                this.x = rect.left + rect.width / 2 - 25;
                this.y = rect.bottom;
                this.updatePosition();
                
                setTimeout(() => {
                    this.setAnimation(1);
                    this.currentAction = 'idle';
                }, 1000);
            }
            this.app.clearElementHighlights();
        }, 1500);
    }

    voila() {
        this.setAnimation(20); // Watering
        this.currentAction = 'summoning';
        
        setTimeout(() => {
            this.app.summonBuddy();
            this.setAnimation(1);
            this.currentAction = 'idle';
        }, 2000);
    }

    toggleAutoMode() {
        this.isAutoMode = !this.isAutoMode;
        
        if (this.isAutoMode) {
            this.element.classList.add('auto-mode');
            this.lastAutoAction = Date.now();
        } else {
            this.element.classList.remove('auto-mode');
            this.currentAction = 'idle';
            this.setAnimation(1);
        }
    }

    moveToElement(element, callback) {
        const rect = element.getBoundingClientRect();
        const targetX = rect.left + rect.width / 2 - 25;
        const targetY = rect.bottom;
        
        this.setAnimation(this.x < targetX ? 8 : 7); // Walking
        this.currentAction = 'moving-to-element';
        
        const moveInterval = setInterval(() => {
            const dx = targetX - this.x;
            const dy = targetY - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 5) {
                clearInterval(moveInterval);
                this.x = targetX;
                this.y = targetY;
                this.updatePosition();
                if (callback) callback();
            } else {
                this.x += dx * 0.1;
                this.y += dy * 0.1;
                this.updatePosition();
            }
        }, 16);
    }

    update() {
        const now = Date.now();
        
        // Handle auto mode
        if (this.isAutoMode && !this.isDragging && !this.isFalling && now - this.lastAutoAction > 3000) {
            this.performRandomAction();
            this.lastAutoAction = now;
        }
        
        // Handle mouse following
        if (this.mouseFollowMode && !this.isDragging) {
            this.updateMouseFollow();
        }
        
        // Handle physics and movement
        this.updatePhysics();
        
        // Handle action timers
        if (this.actionTimer > 0 && now > this.actionTimer) {
            this.actionTimer = 0;
            this.finishCurrentAction();
        }
        
        this.updatePosition();
    }

    updateMouseFollow() {
        const dx = this.app.mousePosition.x - (this.x + 25);
        const dy = this.app.mousePosition.y - (this.y + 25);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (this.mouseFollowMode === 'pin') {
            this.x = this.app.mousePosition.x - 25;
            this.y = this.app.mousePosition.y - 25;
            this.setAnimation(14); // Being held
        } else if (this.mouseFollowMode === 'chase') {
            if (distance > 10) {
                this.velX = (dx / distance) * 2;
                this.velY = (dy / distance) * 2;
                this.setAnimation(23); // Chasing
            } else {
                this.velX *= 0.9;
                this.velY *= 0.9;
            }
        }
    }

    updatePhysics() {
        if (this.isDragging) return;
        
        // Handle falling physics
        if (this.isFalling) {
            this.velY += 0.8; // Stronger gravity for falling
            this.y += this.velY;
            
            // Check for ground collision
            if (this.y >= window.innerHeight - 130) {
                this.y = window.innerHeight - 130;
                this.velY = 0;
                this.isFalling = false;
                this.hasLanded = true;
                
                // Landing animation
                this.setAnimation(3); // Landing
                setTimeout(() => {
                    this.setAnimation(1); // Standing
                    this.currentAction = 'idle';
                }, 500);
                
                return;
            }
        }
        
        // Apply gravity if not on ground and not climbing
        if (!this.isClimbing && this.y < window.innerHeight - 130 && !this.isFalling) {
            this.velY += 0.5; // Normal gravity
        }
        
        // Handle walking to target
        if (this.targetX !== undefined) {
            const dx = this.targetX - this.x;
            if (Math.abs(dx) < 5) {
                this.x = this.targetX;
                this.velX = 0;
                this.targetX = undefined;
                if (this.walkCallback) {
                    this.walkCallback();
                    this.walkCallback = null;
                }
            }
        }
        
        // Apply velocity
        this.x += this.velX;
        this.y += this.velY;
        
        // Boundary checking
        this.x = Math.max(0, Math.min(window.innerWidth - 50, this.x));
        
        // Ground collision
        if (this.y >= window.innerHeight - 130) {
            this.y = window.innerHeight - 130;
            this.velY = 0;
            this.isClimbing = false;
        }
        
        // Climbing logic
        if (this.isClimbing) {
            if (this.y <= 0) {
                this.y = 25;
                this.isClimbing = false;
                this.setAnimation(1);
                this.currentAction = 'idle';
            }
        }
        
        // Apply friction
        this.velX *= 0.95;
        if (this.y >= window.innerHeight - 130) {
            this.velX *= 0.8; // More friction on ground
        }
    }

    finishCurrentAction() {
        switch(this.currentAction) {
            case 'thrown':
            case 'walking':
            case 'running':
            case 'crawling':
            case 'jumping':
            case 'climbing':
            case 'playing':
            case 'eating':
            case 'spinning':
                this.setAnimation(1);
                this.currentAction = 'idle';
                this.velX = 0;
                this.velY = 0;
                this.isClimbing = false;
                break;
            case 'sleeping':
                // Wake up with stretch
                this.setAnimation(21);
                setTimeout(() => {
                    this.setAnimation(1);
                    this.currentAction = 'idle';
                }, 1000);
                break;
        }
    }

    performRandomAction() {
        if (this.currentAction !== 'idle' && this.currentAction !== 'sitting') return;
        
        const safeActions = [
            'walk-left', 'walk-right', 'walk-center', 'sit-down', 'lie-down',
            'run-floor', 'crawl-floor', 'climb-left', 'climb-right',
            'play', 'sleep', 'eat', 'spin-head', 'face-mouse'
        ];
        
        const randomAction = safeActions[Math.floor(Math.random() * safeActions.length)];
        this.executeCommand(randomAction);
    }

    updatePosition() {
        this.element.style.left = `${this.x}px`;
        this.element.style.top = `${this.y}px`;
    }

    cleanup() {
        // Remove event listeners to prevent memory leaks
        document.removeEventListener('mousemove', this.mouseMoveHandler);
        document.removeEventListener('mouseup', this.mouseUpHandler);
        
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
    }
}

// Initialize the application
const desktopBuddyApp = new DesktopBuddy();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    desktopBuddyApp.cleanup();
});