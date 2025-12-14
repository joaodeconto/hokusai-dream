import { WaveCanvas } from './components/WaveCanvas';
import { TouchOverlay } from './components/TouchOverlay';
import { soundEngine } from './audio/SoundEngine';

function App() {
  const [params, setParams] = useState({
    hue: 200,      // Blue-ish default
    intensity: 0.5,
    speed: 0.5,
    surprise: 0.2
  });

  // Sync Params with Sound Engine
  useEffect(() => {
    // Volume is mapped to Intensity for simplicity in this refined model, 
    // or we could separate them. Let's map volume to Intensity * 0.8
    soundEngine.setParams({
      volume: params.intensity * 0.8,
      intensity: params.intensity,
      surprise: params.surprise
    });
  }, [params]);

  const [feedback, setFeedback] = useState({ label: '', value: '' });
  const [activeZone, setActiveZone] = useState(null);

  const handleFeedback = (zone, fb) => {
    setActiveZone(zone);
    if (fb) setFeedback(fb);
  };

  const startAudio = () => {
    soundEngine.init();
    soundEngine.resume();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-black select-none">
      <WaveCanvas
        hue={params.hue}
        intensity={params.intensity}
        speed={params.speed}
        surprise={params.surprise}
        onParamChange={setParams}
        onFeedback={handleFeedback}
        onStartAudio={startAudio}
      />
      <TouchOverlay activeZone={activeZone} feedback={feedback} />
    </div>
  );
}

export default App;
