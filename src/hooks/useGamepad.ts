import { useEffect, useRef, useState } from 'react';

export interface GamepadInputState {
  connected: boolean;
  controllerName: string;
  moveX: number;
  moveY: number;
}

export type GamepadButtonEvent =
  | 'A'
  | 'B'
  | 'X'
  | 'Y'
  | 'LB'
  | 'RB'
  | 'START'
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT';

const DEADZONE = 0.15;

function applyDeadzone(value: number): number {
  if (Math.abs(value) < DEADZONE) return 0;
  const sign = Math.sign(value);
  return (sign * (Math.abs(value) - DEADZONE)) / (1 - DEADZONE);
}

export function useGamepad(onButtonPress?: (btn: GamepadButtonEvent) => void) {
  const [connected, setConnected] = useState(false);
  const [controllerName, setControllerName] = useState('');
  const axisRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevButtonsRef = useRef<Record<number, boolean>>({});
  const stickNavCooldownRef = useRef<number>(0);
  const callbackRef = useRef(onButtonPress);
  const connectedRef = useRef(false);

  useEffect(() => {
    callbackRef.current = onButtonPress;
  }, [onButtonPress]);

  useEffect(() => {
    const checkGamepads = () => {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const active = Array.from(pads).find((p) => p && p.connected);
      const isConn = Boolean(active);
      connectedRef.current = isConn;
      setConnected(isConn);
      setControllerName(active ? active.id : '');
    };

    const handleConnect = (e: GamepadEvent) => {
      connectedRef.current = true;
      setConnected(true);
      setControllerName(e.gamepad.id);
    };

    const handleDisconnect = () => {
      checkGamepads();
    };

    checkGamepads();
    window.addEventListener('gamepadconnected', handleConnect);
    window.addEventListener('gamepaddisconnected', handleDisconnect);

    let rafId = 0;

    const poll = (now: number) => {
      if (navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = Array.from(pads).find((p) => p && p.connected);

        if (pad) {
          if (!connectedRef.current) {
            connectedRef.current = true;
            setConnected(true);
            setControllerName(pad.id);
          }

          // Analog left stick with 0.15 deadzone
          let rawX = applyDeadzone(pad.axes[0] ?? 0);
          let rawY = applyDeadzone(pad.axes[1] ?? 0);

          // D-Pad (standard mapping: 12=Up, 13=Down, 14=Left, 15=Right)
          const dpadUp = Boolean(pad.buttons[12]?.pressed);
          const dpadDown = Boolean(pad.buttons[13]?.pressed);
          const dpadLeft = Boolean(pad.buttons[14]?.pressed);
          const dpadRight = Boolean(pad.buttons[15]?.pressed);

          if (dpadLeft) rawX = -1;
          else if (dpadRight) rawX = 1;
          if (dpadUp) rawY = -1;
          else if (dpadDown) rawY = 1;

          // Normalize diagonal
          const mag = Math.hypot(rawX, rawY);
          if (mag > 1) {
            rawX /= mag;
            rawY /= mag;
          }

          axisRef.current = { x: rawX, y: rawY };

          // Edge-triggered button presses
          const buttonMap: Array<[number, GamepadButtonEvent]> = [
            [0, 'A'],
            [1, 'B'],
            [2, 'X'],
            [3, 'Y'],
            [4, 'LB'],
            [5, 'RB'],
            [9, 'START'],
            [12, 'UP'],
            [13, 'DOWN'],
            [14, 'LEFT'],
            [15, 'RIGHT'],
          ];

          for (const [idx, eventName] of buttonMap) {
            const isPressed = Boolean(pad.buttons[idx]?.pressed);
            const wasPressed = Boolean(prevButtonsRef.current[idx]);
            if (isPressed && !wasPressed) {
              callbackRef.current?.(eventName);
            }
            prevButtonsRef.current[idx] = isPressed;
          }

          // Left analog stick menu navigation repeat (every 220ms when tilted > 0.65)
          if (now - stickNavCooldownRef.current > 220) {
            const stickX = applyDeadzone(pad.axes[0] ?? 0);
            const stickY = applyDeadzone(pad.axes[1] ?? 0);
            if (Math.abs(stickY) > 0.65 && Math.abs(stickY) >= Math.abs(stickX)) {
              callbackRef.current?.(stickY < 0 ? 'UP' : 'DOWN');
              stickNavCooldownRef.current = now;
            } else if (Math.abs(stickX) > 0.65) {
              callbackRef.current?.(stickX < 0 ? 'LEFT' : 'RIGHT');
              stickNavCooldownRef.current = now;
            }
          }
        } else {
          if (connectedRef.current) {
            connectedRef.current = false;
            setConnected(false);
            setControllerName('');
          }
          axisRef.current = { x: 0, y: 0 };
        }
      }

      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', handleConnect);
      window.removeEventListener('gamepaddisconnected', handleDisconnect);
    };
  }, []);

  return {
    connected,
    controllerName,
    axisRef,
  };
}
