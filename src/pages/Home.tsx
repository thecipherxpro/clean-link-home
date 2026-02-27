import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import clinlixLogo from "@/assets/clinlix-logo.png";

const CleaningIllustration = () => (
  <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-200 h-200">
    {/* Background circle */}
    <motion.circle
      cx="200"
      cy="200"
      r="160"
      fill="hsl(213 60% 95%)"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    />
    {/* Sparkle dots */}
    {[
      { cx: 90, cy: 80, delay: 0.8 },
      { cx: 320, cy: 100, delay: 1.0 },
      { cx: 70, cy: 280, delay: 1.2 },
      { cx: 340, cy: 260, delay: 0.9 },
      { cx: 160, cy: 60, delay: 1.1 },
      { cx: 280, cy: 340, delay: 1.3 },
    ].map((dot, i) => (
      <motion.circle
        key={i}
        cx={dot.cx}
        cy={dot.cy}
        r="5"
        fill="hsl(213 94% 48%)"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [0, 1, 0.6, 1], scale: [0, 1.2, 0.8, 1] }}
        transition={{ delay: dot.delay, duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
      />
    ))}
    {/* House shape */}
    <motion.path
      d="M200 100 L290 170 L290 300 L110 300 L110 170 Z"
      fill="hsl(0 0% 100%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="3"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ delay: 0.3, duration: 1 }}
    />
    {/* Door */}
    <motion.rect
      x="175"
      y="230"
      width="50"
      height="70"
      rx="4"
      fill="hsl(213 94% 48%)"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ delay: 0.8, duration: 0.5 }}
      style={{ transformOrigin: "200px 300px" }}
    />
    {/* Door knob */}
    <motion.circle
      cx="215"
      cy="268"
      r="4"
      fill="hsl(0 0% 100%)"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.3 }}
    />
    {/* Window left */}
    <motion.rect
      x="130"
      y="190"
      width="35"
      height="30"
      rx="3"
      fill="hsl(213 60% 95%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="2"
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.0 }}
    />
    {/* Window right */}
    <motion.rect
      x="235"
      y="190"
      width="35"
      height="30"
      rx="3"
      fill="hsl(213 60% 95%)"
      stroke="hsl(213 94% 48%)"
      strokeWidth="2"
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.1 }}
    />
    {/* Broom */}
    <motion.g
      initial={{ x: 30, opacity: 0, rotate: -15 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ delay: 1.4, duration: 0.6, type: "spring" }}
    >
      <line x1="310" y1="140" x2="330" y2="290" stroke="hsl(38 92% 50%)" strokeWidth="4" strokeLinecap="round" />
      <path d="M320 280 L340 310 L320 320 L330 310 L310 320 L320 310 L300 310 Z" fill="hsl(213 94% 48%)" />
    </motion.g>
    {/* Bubbles */}
    {[
      { cx: 100, cy: 160, r: 12, delay: 1.6 },
      { cx: 120, cy: 130, r: 8, delay: 1.8 },
      { cx: 85, cy: 140, r: 6, delay: 2.0 },
    ].map((b, i) => (
      <motion.circle
        key={`bubble-${i}`}
        cx={b.cx}
        cy={b.cy}
        r={b.r}
        fill="none"
        stroke="hsl(213 94% 48%)"
        strokeWidth="1.5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: [0, 0.7, 0], y: [20, -30] }}
        transition={{ delay: b.delay, duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
      />
    ))}
    {/* Checkmark badge */}
    <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.5, type: "spring", stiffness: 200 }}>
      <circle cx="300" cy="160" r="22" fill="hsl(152 69% 40%)" />
      <path
        d="M290 160 L297 167 L312 152"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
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
            onClick={() => navigate("/login")}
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
