import type { AimAssessment, Vector3 } from '@/lib/trail/measure';
import { useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import { DeviceMotion } from 'expo-sensors';
import { assessAim, gravityFromMotion } from '@/lib/trail/measure';

type MotionSubscription = ReturnType<typeof DeviceMotion.addListener>;

const UPDATE_INTERVAL_MS = 50;
// One second of samples is averaged into each reading
const SAMPLE_COUNT = 20;
// Samples right after the tap are dropped, since the tap jolts the phone
const SETTLE_MS = 600;
const LOCK_TIMEOUT_MS = 10_000;

/**
 * The back camera's angle above or below the horizon, from the motion
 * sensor. lock() waits for a steady second after the tap and hands back
 * that second's average angle.
 */
export function useAim() {
  const [isActive, setIsActive] = useState(false);
  const [live, setLive] = useState<AimAssessment | null>(null);
  const [locking, setLocking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const subscriptionRef = useRef<MotionSubscription | null>(null);
  const samplesRef = useRef<Vector3[]>([]);
  const countRef = useRef(0);
  const pendingRef = useRef<{
    startedAt: number;
    resolve: (elevationDegrees: number | null) => void;
  } | null>(null);

  const settlePending = (value: number | null) => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    setLocking(false);
    pending?.resolve(value);
  };

  const handleSample = (gravity: Vector3) => {
    const pending = pendingRef.current;
    if (pending && Date.now() - pending.startedAt < SETTLE_MS) {
      samplesRef.current = [];
      return;
    }
    const samples = [...samplesRef.current, gravity].slice(-SAMPLE_COUNT);
    samplesRef.current = samples;
    countRef.current += 1;
    if (samples.length < SAMPLE_COUNT) return;
    const assessment = assessAim(samples);
    if (!assessment) return;

    if (pending) {
      if (assessment.steady) {
        Vibration.vibrate();
        settlePending(assessment.elevationDegrees);
      } else if (Date.now() - pending.startedAt > LOCK_TIMEOUT_MS) {
        setMessage(
          "Couldn't get a steady reading. Hold the phone with both hands, elbows in, and try again.",
        );
        settlePending(null);
      }
    }
    // Refresh the screen a few times a second, not twenty
    if (countRef.current % 4 === 0) setLive(assessment);
  };

  const stop = () => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    samplesRef.current = [];
    settlePending(null);
    setIsActive(false);
    setLive(null);
  };

  useEffect(
    () => () => {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      pendingRef.current?.resolve(null);
      pendingRef.current = null;
    },
    [],
  );

  const start = async () => {
    if (subscriptionRef.current) return;
    try {
      if (!(await DeviceMotion.isAvailableAsync())) {
        setMessage('This phone has no motion sensor, so it can’t aim.');
        return;
      }
      const permission = await DeviceMotion.requestPermissionsAsync();
      if (!permission.granted) {
        setMessage('Motion access was not allowed. Allow it in Settings.');
        return;
      }
    } catch {
      setMessage('The motion sensor could not be started.');
      return;
    }
    if (subscriptionRef.current) return;
    samplesRef.current = [];
    DeviceMotion.setUpdateInterval(UPDATE_INTERVAL_MS);
    subscriptionRef.current = DeviceMotion.addListener(measurement => {
      const gravity = gravityFromMotion(
        measurement.acceleration,
        measurement.accelerationIncludingGravity,
      );
      if (gravity) handleSample(gravity);
    });
    setIsActive(true);
    setMessage(null);
  };

  // The steady aim angle in degrees, or null if it timed out or stopped
  const lock = () =>
    new Promise<number | null>(resolve => {
      if (!subscriptionRef.current) {
        resolve(null);
        return;
      }
      pendingRef.current?.resolve(null);
      samplesRef.current = [];
      pendingRef.current = { startedAt: Date.now(), resolve };
      setLocking(true);
      setMessage(null);
    });

  return { isActive, live, locking, message, start, stop, lock };
}
