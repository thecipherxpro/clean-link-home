import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { DotLottie } from '@lottiefiles/dotlottie-web';
import { useEffect, useRef } from 'react';
import clinlixLogo from '@/assets/clinlix-logo.png';

const Home = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const dotLottie = new DotLottie({
      canvas: canvasRef.current,
      src: '/animations/Home_1.lottie',
      autoplay: true,
      loop: true,
    });
    return () => dotLottie.destroy();
  }, []);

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
        className="w-full max-w-sm mx-auto my-4 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <canvas ref={canvasRef} width={600} height={600} className="w-full h-auto max-h-[55vh]" />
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
