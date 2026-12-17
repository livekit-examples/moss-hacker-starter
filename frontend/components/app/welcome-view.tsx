import Image from 'next/image';
import { Button } from '@/components/ui/button';

interface WelcomeViewProps {
  startButtonText: string;
  isConnecting: boolean;
  onStartCall: () => void;
}

/** The screen before a call starts. */
export function WelcomeView({ startButtonText, isConnecting, onStartCall }: WelcomeViewProps) {
  return (
    <div className="grid h-full grid-rows-[1fr_40%] lg:grid-cols-2 lg:grid-rows-1">
      <section className="flex flex-col items-start justify-center gap-6 p-6 lg:p-16">
        <h1 className="font-display text-6xl text-balance lg:text-8xl lg:leading-none">
          What can we get you?
        </h1>
        <p className="max-w-md text-lg">
          Order out loud from a voice agent running on Moss Inference.
        </p>
        <Button size="lg" disabled={isConnecting} onClick={onStartCall} className="px-8 text-base">
          {isConnecting ? 'Connecting' : startButtonText}
        </Button>
      </section>

      <div className="relative border-t lg:border-t-0 lg:border-l">
        <Image
          fill
          priority
          src="/espresso.jpg"
          alt="A cup of espresso on a black saucer, seen from above"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover sepia-[0.28]"
        />
      </div>
    </div>
  );
}
