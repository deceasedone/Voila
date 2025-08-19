const STATE_MAP = {
    'init': 0,
    'falling': 1,
    'landing': 2,
    'idle': 3,
    'held': 4,
    'walkingleft': 5,
    'sit': 6,
    'climbleftwall': 7,
    'chasemouse': 8,
    'jumptoelement': 9,
    'throwelement': 10,
    'voila': 11,
};


export class Buddy {
    constructor() {
        // --- State Management ---
        this.currentState = 'init';
        this.isMenuOpen = false;
        this.isDragging = false;

        // --- DOM Elements ---
        this.container = document.createElement('div');
        this.container.className = 'buddy-container';
        
        this.buddyEl = document.createElement('div');
        this.buddyEl.className = 'buddy';
        
        this.menuEl = this.createMenu();

        // --- Assembly ---
        this.container.appendChild(this.buddyEl);
        this.container.appendChild(this.menuEl);
        document.body.appendChild(this.container);

        // --- Initial Position ---
        const startX = Math.random() * (window.innerWidth - 80);
        gsap.set(this.container, { x: startX, y: -100 });

        this.addEventListeners();
        
        // --- FIX: Defer the initial fall to the next browser tick. ---
        // This gives the browser time to render the element and calculate its height.
        setTimeout(() => this.fall(), 0);
    }

    setAnimation(stateName) {
        this.currentState = stateName;
        this.buddyEl.textContent = STATE_MAP[stateName] || '99';
        console.log("Current state:", stateName);
    }

    fall() {
        this.setAnimation('falling');
        // Now that the element is rendered, this height calculation will be correct.
        const floorY = window.innerHeight - this.buddyEl.offsetHeight;
        
        gsap.to(this.container, {
            y: floorY,
            duration: 1.5,
            ease: 'bounce.out',
            onComplete: () => this.land()
        });
    }

    land() {
        this.setAnimation('landing');
        gsap.fromTo(this.buddyEl, 
            { scaleY: 0.8, scaleX: 1.2 }, 
            { scaleY: 1, scaleX: 1, duration: 0.3, onComplete: () => this.setAnimation('idle') }
        );
    }

    addEventListeners() {
        this.container.addEventListener('mousedown', this.startDrag.bind(this));
        document.addEventListener('mousemove', this.drag.bind(this));
        document.addEventListener('mouseup', this.endDrag.bind(this));
        
        this.container.addEventListener('click', (e) => {
            if (this.draggedDistance < 5) {
                this.toggleMenu();
            }
        });
    }

    startDrag(e) {
        if (this.isMenuOpen) return;
        this.isDragging = true;
        gsap.killTweensOf(this.container);
        this.draggedDistance = 0;
        this.setAnimation('held');
        this.container.style.cursor = 'grabbing';
        
        this.xProxy = gsap.getProperty(this.container, "x");
        this.yProxy = gsap.getProperty(this.container, "y");
        this.xVelocity = 0;
        this.yVelocity = 0;

        this.velocityTracker = gsap.ticker.add(() => {
            const newX = gsap.getProperty(this.container, "x");
            const newY = gsap.getProperty(this.container, "y");
            this.xVelocity = newX - this.xProxy;
            this.yVelocity = newY - this.yProxy;
            this.xProxy = newX;
            this.yProxy = newY;
        });
    }

    drag(e) {
        if (!this.isDragging) return;
        this.draggedDistance += Math.abs(e.movementX) + Math.abs(e.movementY);
        gsap.set(this.container, { 
            x: e.clientX - this.buddyEl.offsetWidth / 2, 
            y: e.clientY - this.buddyEl.offsetHeight / 2,
        });
    }

    endDrag() {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.container.style.cursor = 'grab';
        gsap.ticker.remove(this.velocityTracker);

        gsap.to(this.container, {
            x: `+=${this.xVelocity * 10}`,
            y: `+=${this.yVelocity * 10}`,
            duration: 1,
            ease: 'power1.out',
            onComplete: () => this.fall()
        });
    }

    createMenu() {
        const menu = document.createElement('div');
        menu.className = 'buddy-menu';
        
        const commands = [
            'Walk Left', 'Sit', 'Climb Left Wall', 'Chase Mouse', 
            'Jump To Element', 'Throw Element', 'Voila', 'Remove'
        ];

        commands.forEach(cmd => {
            const button = document.createElement('button');
            button.innerText = cmd;
            button.dataset.action = cmd.toLowerCase().replace(/ /g, '');
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                this.performAction(button.dataset.action);
                this.toggleMenu();
            });
            menu.appendChild(button);
        });
        
        return menu;
    }

    toggleMenu() {
        this.isMenuOpen = !this.isMenuOpen;
        this.menuEl.style.display = this.isMenuOpen ? 'block' : 'none';
    }

    performAction(action) {
        console.log(`Action performed: ${action}`);
        switch(action) {
            case 'remove':
                gsap.to(this.container, { opacity: 0, scale: 0, duration: 0.3, onComplete: () => this.container.remove() });
                break;
            default:
                this.setAnimation(action);
        }
    }
}