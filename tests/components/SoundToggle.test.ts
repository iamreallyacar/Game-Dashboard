// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SoundPlayer } from '../../apps/web/src/audio/sound-player.js';
import type { SoundPlayerEnvironment } from '../../apps/web/src/audio/sound-player.js';
import SoundToggle from '../../apps/web/src/components/SoundToggle.svelte';

const soundPlayerTest = vi.hoisted(() => ({
  storage: null as unknown as Storage,
  player: null as unknown as SoundPlayer,
  replacePlayer: () => undefined,
}));

vi.mock('../../apps/web/src/audio/sound-player.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../apps/web/src/audio/sound-player.js')>();
  const { MemoryStorage } = await import('../../apps/web/src/test-support/memory-storage.js');
  const storage = new MemoryStorage();
  const environment: SoundPlayerEnvironment = {
    storage,
    createAudioContext: () => {
      throw new Error('The mute control test must not start audio.');
    },
    fetchClipBytes: () => Promise.resolve(new ArrayBuffer(0)),
    chooseOptionIndex: () => 0,
  };
  const makePlayer = (): SoundPlayer => new actual.SoundPlayer(environment);
  soundPlayerTest.storage = storage;
  soundPlayerTest.player = makePlayer();
  soundPlayerTest.replacePlayer = () => {
    soundPlayerTest.player = makePlayer();
  };
  return { ...actual, getSoundPlayer: () => soundPlayerTest.player };
});

beforeEach(() => {
  soundPlayerTest.storage.clear();
  soundPlayerTest.replacePlayer();
});

afterEach(cleanup);

describe('components/SoundToggle.svelte (SYS-23)', () => {
  it('SoundToggle_shows_Sound_on_Mute_sound_as_its_visible_text_and_accessible_name_with_aria_pressed_false_while_sound_is_on', () => {
    render(SoundToggle);

    const control = screen.getByRole('button', { name: 'Sound on. Mute sound' });

    expect(control.textContent.trim()).toBe('Sound on. Mute sound');
    expect(control.getAttribute('aria-pressed')).toBe('false');
  });

  it('SoundToggle_shows_Sound_off_Unmute_sound_as_its_visible_text_and_accessible_name_with_aria_pressed_true_after_muting', async () => {
    render(SoundToggle);
    await fireEvent.click(screen.getByRole('button'));

    const control = screen.getByRole('button', { name: 'Sound off. Unmute sound' });

    expect(control.textContent.trim()).toBe('Sound off. Unmute sound');
    expect(control.getAttribute('aria-pressed')).toBe('true');
  });

  it('SoundToggle_mutes_and_unmutes_the_shared_player_and_writes_each_choice_to_the_device_storage', async () => {
    render(SoundToggle);
    const control = screen.getByRole('button');

    await fireEvent.click(control);
    expect(soundPlayerTest.player.muted).toBe(true);
    soundPlayerTest.replacePlayer();
    expect(soundPlayerTest.player.muted).toBe(true);

    cleanup();
    render(SoundToggle);
    await fireEvent.click(screen.getByRole('button'));
    expect(soundPlayerTest.player.muted).toBe(false);
    soundPlayerTest.replacePlayer();
    expect(soundPlayerTest.player.muted).toBe(false);
  });

  it('SoundToggle_starts_from_the_stored_choice_so_a_reload_keeps_sound_off', () => {
    soundPlayerTest.player.setMuted(true);
    soundPlayerTest.replacePlayer();

    render(SoundToggle);

    const control = screen.getByRole('button', { name: 'Sound off. Unmute sound' });
    expect(control.textContent.trim()).toBe('Sound off. Unmute sound');
    expect(control.getAttribute('aria-pressed')).toBe('true');
  });
});
