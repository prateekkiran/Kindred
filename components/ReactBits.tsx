
import React, { useRef, useState, useEffect, ReactNode } from 'react';

// --- 1. SPOTLIGHT CARD ---
// Adds a mouse-following gradient effect to cards
interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({ 
  children, 
  className = "", 
  spotlightColor = "rgba(99, 102, 241, 0.15)" // Indigo default
}) => {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseEnter = () => setOpacity(1);
  const handleMouseLeave = () => setOpacity(0);

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 z-0"
        style={{
          opacity,
          background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 40%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

// --- 2. COUNT UP ---
// Smoothly animates numbers from start to end
interface CountUpProps {
  to: number;
  from?: number;
  duration?: number; // ms
  className?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

export const CountUp: React.FC<CountUpProps> = ({ 
  to, 
  from = 0, 
  duration = 1000, 
  className = "",
  prefix = "",
  suffix = "",
  decimals = 0
}) => {
  const [count, setCount] = useState(from);

  useEffect(() => {
    let startTime: number | null = null;
    let animationFrameId: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / duration, 1);
      
      // Easing function (easeOutExpo)
      const ease = percentage === 1 ? 1 : 1 - Math.pow(2, -10 * percentage);
      
      const currentCount = from + (to - from) * ease;
      setCount(currentCount);

      if (percentage < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [to, from, duration]);

  return (
    <span className={className}>
      {prefix}{count.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}
    </span>
  );
};

// --- 3. BLUR FADE ---
// Staggers children entrance with a blur filter
interface BlurFadeProps {
  children: ReactNode;
  delay?: number;
  yOffset?: number;
  className?: string;
  blur?: string;
}

export const BlurFade: React.FC<BlurFadeProps> = ({ 
  children, 
  delay = 0, 
  yOffset = 10,
  className = "",
  blur = "8px"
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay * 1000);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className={`transition-all duration-700 ease-out ${className}`}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0)' : `translateY(${yOffset}px)`,
        filter: isVisible ? 'blur(0px)' : `blur(${blur})`
      }}
    >
      {children}
    </div>
  );
};

// --- 4. DECRYPTED TEXT ---
// Cyberpunk style text reveal for AI elements
interface DecryptedTextProps {
  text: string;
  speed?: number;
  className?: string;
  revealDelay?: number;
  parentHover?: boolean; // Trigger on parent hover?
}

const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+";

export const DecryptedText: React.FC<DecryptedTextProps> = ({ 
  text, 
  speed = 50, 
  className = "", 
  revealDelay = 0 
}) => {
  const [displayText, setDisplayText] = useState(text);
  const [isScrambling, setIsScrambling] = useState(false);
  
  useEffect(() => {
    let interval: any;
    let timeout: any;
    let iteration = 0;

    const startScramble = () => {
      setIsScrambling(true);
      interval = setInterval(() => {
        setDisplayText(prev => 
          text
            .split("")
            .map((letter, index) => {
              if (index < iteration) {
                return text[index];
              }
              return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
            })
            .join("")
        );

        if (iteration >= text.length) {
          clearInterval(interval);
          setIsScrambling(false);
        }

        iteration += 1 / 3;
      }, speed);
    };

    timeout = setTimeout(startScramble, revealDelay);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [text, speed, revealDelay]);

  return <span className={className}>{displayText}</span>;
};

// --- 5. TILTED CARD ---
// 3D tilt effect on hover
interface TiltedCardProps {
  children: ReactNode;
  className?: string;
  rotateScale?: number; // How much rotation (default 15)
  scaleOnHover?: number; // Scale up (default 1.05)
}

export const TiltedCard: React.FC<TiltedCardProps> = ({ 
  children, 
  className = "",
  rotateScale = 5,
  scaleOnHover = 1.02
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate rotation: center is (0,0), range is -0.5 to 0.5
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((y - centerY) / centerY) * -rotateScale; // Invert Y for correct tilt
    const rotateY = ((x - centerX) / centerX) * rotateScale;

    ref.current.style.transform = `perspective(1000px) scale(${scaleOnHover}) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = `perspective(1000px) scale(1) rotateX(0deg) rotateY(0deg)`;
  };

  return (
    <div
      ref={ref}
      className={`transition-transform duration-200 ease-out ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transformStyle: 'preserve-3d' }}
    >
      {children}
    </div>
  );
};

// --- 6. MAGNET ---
// Element gravitates towards cursor
interface MagnetProps {
  children: ReactNode;
  className?: string;
  padding?: number; // Detection radius padding
  disabled?: boolean;
}

export const Magnet: React.FC<MagnetProps> = ({ 
  children, 
  className = "",
  padding = 50,
  disabled = false
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;
    const { left, top, width, height } = ref.current.getBoundingClientRect();
    
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    
    // Distance from center
    const distX = e.clientX - centerX;
    const distY = e.clientY - centerY;

    setPosition({ x: distX * 0.2, y: distY * 0.2 });
  };

  const handleMouseLeave = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${className} transition-transform duration-200 ease-out`}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
    >
      {children}
    </div>
  );
};

// --- 7. SHINY BUTTON ---
// Shimmering button effect
interface ShinyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  className?: string;
  color?: string; // Hex for the shine color
}

export const ShinyButton: React.FC<ShinyButtonProps> = ({ 
  children, 
  className = "", 
  color = "#ffffff",
  ...props 
}) => {
  return (
    <button
      className={`relative overflow-hidden group ${className}`}
      {...props}
    >
      {/* Shine element */}
      <div 
        className="absolute top-0 -left-[100%] w-full h-full transform skew-x-[-20deg] transition-all duration-1000 group-hover:left-[100%]"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}40, transparent)`
        }}
      />
      <div className="relative z-10">
        {children}
      </div>
    </button>
  );
};

// --- 8. ANIMATED GRADIENT TEXT ---
interface AnimatedGradientTextProps {
  text: string;
  className?: string;
  colors?: string[];
}

export const AnimatedGradientText: React.FC<AnimatedGradientTextProps> = ({
  text,
  className = "",
  colors = ["#6366f1", "#a855f7", "#ec4899"] // Indigo, Purple, Pink
}) => {
  return (
    <span 
      className={`bg-clip-text text-transparent bg-[length:300%_300%] animate-gradient-text ${className}`}
      style={{
        backgroundImage: `linear-gradient(to right, ${colors.join(', ')})`
      }}
    >
      {text}
    </span>
  );
};
