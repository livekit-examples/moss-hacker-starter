'use client';

import { useState } from 'react';
import {
  type AgentState,
  useAgent,
  useSessionContext,
  useSessionMessages,
} from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { AgentAudioVisualizerBar } from '@/components/agents-ui/agent-audio-visualizer-bar';
import { AgentChatTranscript } from '@/components/agents-ui/agent-chat-transcript';
import { AgentControlBar } from '@/components/agents-ui/agent-control-bar';
import { MenuBoard } from '@/components/app/menu-board';
import { OrderTicket } from '@/components/app/order-ticket';
import { useCoffeeOrder } from '@/hooks/useCoffeeOrder';

/** What the barista is doing, in the words of the shop. */
const BARISTA_STATUS: Partial<Record<AgentState, string>> = {
  listening: 'The barista is listening',
  thinking: 'The barista is thinking',
  speaking: 'The barista is speaking',
};

interface CoffeeShopViewProps {
  appConfig: AppConfig;
}

/** The call screen: the menu, the conversation, and the live order ticket. */
export function CoffeeShopView({ appConfig }: CoffeeShopViewProps) {
  const session = useSessionContext();
  const { messages } = useSessionMessages(session);
  const { state, microphoneTrack } = useAgent();
  const { menu, order, pay } = useCoffeeOrder();
  const [isTyping, setIsTyping] = useState(false);

  return (
    <div className="grid h-full overflow-y-auto lg:grid-cols-[17rem_minmax(0,1fr)_24rem] lg:overflow-hidden">
      <MenuBoard menu={menu} />

      <section
        aria-label="Conversation"
        className="flex h-[70svh] min-h-0 flex-col border-y lg:h-auto lg:border-x lg:border-y-0"
      >
        <div className="flex items-center gap-4 border-b px-6 py-4">
          <AgentAudioVisualizerBar
            size="sm"
            barCount={5}
            state={state}
            audioTrack={microphoneTrack}
            className="text-primary"
          />
          <p className="font-medium">{BARISTA_STATUS[state] ?? 'Calling the barista over'}</p>
        </div>

        <AgentChatTranscript
          agentState={state}
          messages={messages}
          className="min-h-0 px-2 [&_.text-sm]:text-base"
        />

        <AgentControlBar
          controls={{
            leave: true,
            microphone: true,
            chat: appConfig.supportsChatInput,
            camera: appConfig.supportsVideoInput,
            screenShare: appConfig.supportsScreenShare,
          }}
          isConnected={session.isConnected}
          isChatOpen={isTyping}
          onIsChatOpenChange={setIsTyping}
          onDisconnect={session.end}
          className="m-4 drop-shadow-none"
        />
      </section>

      <OrderTicket order={order} onPay={pay} />
    </div>
  );
}
