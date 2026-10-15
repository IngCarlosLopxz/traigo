import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export class AlertService {
  private static audioCtx: AudioContext | null = null;

  /**
   * Reproduce una secuencia de dos tonos de alta frecuencia con AudioContext
   * y activa la vibración en el dispositivo para asegurar que el conductor
   * escuche la alerta sin depender de archivos de audio externos.
   */
  static playTripAlertSound() {
    try {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContextClass();
      }

      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      // Secuencia de alerta tipo radio/despacho (880Hz -> 1760Hz -> 1175Hz)
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1760, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(1175, ctx.currentTime + 0.25);

      gain.gain.setValueAtTime(0.6, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);

      // Vibración de alerta en dispositivos móviles
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([350, 120, 350, 120, 500]);
      }
    } catch (e) {
      console.warn('[AlertService] Error al reproducir audio de alerta:', e);
    }
  }

  /**
   * Emite una notificación nativa en Android / iOS si la app está en segundo plano.
   */
  static async triggerBackgroundNotification(rideTitle: string, distanceStr: string) {
    if (!Capacitor.isNativePlatform()) return;

    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            title: `🔔 ${rideTitle}`,
            body: `Nuevo viaje a ${distanceStr}. ¡Abre para confirmar de inmediato!`,
            id: Math.floor(Date.now() % 100000),
            schedule: { at: new Date(Date.now() + 100) },
            sound: 'res_custom_alert',
            actionTypeId: 'OPEN_RIDE',
            extra: { type: 'new_ride' },
          },
        ],
      });
    } catch (err) {
      console.warn('[AlertService] Error en LocalNotifications:', err);
    }
  }
}
