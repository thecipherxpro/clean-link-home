import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';

const CleaningIllustration = () => (
  <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    {/* Background circle */}
    <motion.circle
      cx="200" cy="200" r="170"
      fill="hsl(213 60% 95%)"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    />

    {/* House body */}
    <motion.rect
      x="120" y="180" width="160" height="130"
      fill="hsl(0 0% 100%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="3"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ delay: 0.3, duration: 0.6 }}
      style={{ transformOrigin: '200px 310px' }}
    />

    {/* Roof */}
    <motion.path
      d="M100 185 L200 105 L300 185 Z"
      fill="hsl(213 94% 48%)"
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.5, type: 'spring' }}
    />

    {/* Chimney */}
    <motion.rect
      x="245" y="115" width="25" height="50"
      fill="hsl(213 80% 40%)"
      rx="2"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ delay: 0.8, duration: 0.4 }}
      style={{ transformOrigin: '257px 165px' }}
    />

    {/* Loading fill - rising from bottom of house */}
    <defs>
      <clipPath id="house-clip">
        <rect x="120" y="180" width="160" height="130" />
      </clipPath>
    </defs>
    <motion.rect
      x="120" y="310" width="160" height="130"
      fill="hsl(213 94% 48% / 0.12)"
      clipPath="url(#house-clip)"
      initial={{ y: 310 }}
      animate={{ y: 180 }}
      transition={{ delay: 1.0, duration: 2.0, ease: 'easeInOut', repeat: Infinity, repeatType: 'loop', repeatDelay: 1.5 }}
    />

    {/* Door */}
    <motion.rect
      x="180" y="245" width="40" height="65"
      rx="4"
      fill="hsl(213 94% 48%)"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ delay: 0.9, duration: 0.4 }}
      style={{ transformOrigin: '200px 310px' }}
    />
    <motion.circle
      cx="212" cy="280" r="3.5"
      fill="hsl(0 0% 100%)"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.3 }}
    />

    {/* Window left */}
    <motion.rect
      x="135" y="210" width="32" height="28"
      rx="3"
      fill="hsl(213 60% 95%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="2"
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.0 }}
    />
    <motion.line x1="151" y1="210" x2="151" y2="238" stroke="hsl(213 94% 48%)" strokeWidth="1.5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} />
    <motion.line x1="135" y1="224" x2="167" y2="224" stroke="hsl(213 94% 48%)" strokeWidth="1.5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} />

    {/* Window right */}
    <motion.rect
      x="233" y="210" width="32" height="28"
      rx="3"
      fill="hsl(213 60% 95%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="2"
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.1 }}
    />
    <motion.line x1="249" y1="210" x2="249" y2="238" stroke="hsl(213 94% 48%)" strokeWidth="1.5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} />
    <motion.line x1="233" y1="224" x2="265" y2="224" stroke="hsl(213 94% 48%)" strokeWidth="1.5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} />

    {/* Spark stars */}
    {[
      { x: 85, y: 120, size: 14, delay: 1.2 },
      { x: 320, y: 130, size: 12, delay: 1.5 },
      { x: 110, y: 280, size: 10, delay: 1.8 },
      { x: 310, y: 260, size: 16, delay: 1.0 },
      { x: 170, y: 80, size: 11, delay: 2.0 },
      { x: 260, y: 90, size: 9, delay: 1.7 },
      { x: 75, y: 200, size: 8, delay: 2.2 },
      { x: 335, y: 190, size: 13, delay: 1.3 },
    ].map((spark, i) => (
      <motion.g key={i} style={{ transformOrigin: `${spark.x}px ${spark.y}px` }}>
        {/* 4-point star spark */}
        <motion.path
          d={`M${spark.x} ${spark.y - spark.size} 
              Q${spark.x + 2} ${spark.y - 2} ${spark.x + spark.size} ${spark.y} 
              Q${spark.x + 2} ${spark.y + 2} ${spark.x} ${spark.y + spark.size} 
              Q${spark.x - 2} ${spark.y + 2} ${spark.x - spark.size} ${spark.y} 
              Q${spark.x - 2} ${spark.y - 2} ${spark.x} ${spark.y - spark.size}Z`}
          fill="hsl(213 94% 48%)"
          initial={{ opacity: 0, scale: 0, rotate: 0 }}
          animate={{ opacity: [0, 1, 0.5, 1, 0], scale: [0, 1.2, 0.9, 1, 0], rotate: [0, 90, 180] }}
          transition={{ delay: spark.delay, duration: 2.5, repeat: Infinity, repeatDelay: 2 }}
        />
      </motion.g>
    ))}

    {/* Shine lines from chimney */}
    {[
      { x1: 250, y1: 108, x2: 240, y2: 85, delay: 1.4 },
      { x1: 258, y1: 108, x2: 258, y2: 80, delay: 1.6 },
      { x1: 266, y1: 108, x2: 276, y2: 85, delay: 1.8 },
    ].map((line, i) => (
      <motion.line
        key={`shine-${i}`}
        x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
        stroke="hsl(213 94% 48%)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ opacity: 0, pathLength: 0 }}
        animate={{ opacity: [0, 0.8, 0], pathLength: [0, 1, 0] }}
        transition={{ delay: line.delay, duration: 2, repeat: Infinity, repeatDelay: 2.5 }}
      />
    ))}

    {/* Checkmark badge */}
    <motion.g
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 1.5, type: 'spring', stiffness: 200 }}
    >
      <circle cx="305" cy="170" r="22" fill="hsl(152 69% 40%)" />
      <path d="M295 170 L302 177 L317 162" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </motion.g>
  </svg>
);

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-between bg-background px-6 py-12">
      {/* Logo */}
      <motion.div
        className="flex items-center gap-3"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <img src={clinlixLogo} alt="Clinlix" className="h-10 w-10 object-contain" />
        <span className="text-2xl font-bold text-foreground">Clinlix</span>
      </motion.div>

      {/* Illustration */}
      <motion.div
        className="w-full max-w-xs mx-auto my-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <CleaningIllustration />
      </motion.div>

      {/* Text + CTA */}
      <div className="w-full max-w-sm space-y-6 text-center">
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Your Home, <span className="text-primary">Spotless</span>
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Book trusted cleaning professionals in seconds. Quality service, every time.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          <Button
            size="lg"
            className="w-full h-14 text-base font-semibold rounded-2xl gap-2 shadow-lg"
            onClick={() => navigate('/login')}
          >
            Continue
            <ArrowRight className="h-5 w-5" />
          </Button>
        </motion.div>

        <motion.p
          className="text-xs text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          By continuing, you agree to our Terms & Privacy Policy
        </motion.p>
      </div>
    </div>
  );
};

export default Home;
