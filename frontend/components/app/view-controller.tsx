'use client';

import { ConnectionState } from 'livekit-client';
import { AnimatePresence, motion } from 'motion/react';
import { useSessionContext } from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { CoffeeShopView } from '@/components/app/coffee-shop-view';
import { WelcomeView } from '@/components/app/welcome-view';

interface ViewControllerProps {
  appConfig: AppConfig;
}

/** Show the welcome screen until a call connects, then the coffee shop. */
export function ViewController({ appConfig }: ViewControllerProps) {
  const { connectionState, isConnected, start } = useSessionContext();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={isConnected ? 'shop' : 'welcome'}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="h-full"
      >
        {isConnected ? (
          <CoffeeShopView appConfig={appConfig} />
        ) : (
          <WelcomeView
            startButtonText={appConfig.startButtonText}
            isConnecting={connectionState === ConnectionState.Connecting}
            onStartCall={start}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
