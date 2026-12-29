export type RewardAdResult = 'rewarded' | 'dismissed' | 'fallback';

export interface RewardAdOptions {
  /** Override the AdMob Rewarded Ad Unit ID (defaults to VITE_ADMOB_REWARDED_AD_UNIT_ID). */
  adUnitId?: string;
  /** Serve Google test ads when true (defaults to VITE_ADMOB_TESTING !== 'false'). */
  isTesting?: boolean;
  /** Placement name used by Google AdSense H5 Games Ads. */
  placementName?: string;
}

interface AdMobPluginLike {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  prepareRewardVideoAd?: (options: {
    adId: string;
    isTesting?: boolean;
  }) => Promise<unknown>;
  showRewardVideoAd?: () => Promise<unknown>;
}

interface AdBreakPlacementInfo {
  breakStatus?:
    | 'notReady'
    | 'timeout'
    | 'invalid'
    | 'error'
    | 'noAdPreloaded'
    | 'frequencyCapped'
    | 'ignored'
    | 'other'
    | 'dismissed'
    | 'viewed';
}

interface AdBreakConfig {
  type: 'reward';
  name: string;
  beforeReward?: (showAdFn: () => void) => void;
  adViewed?: () => void;
  adDismissed?: () => void;
  adBreakDone?: (placementInfo: AdBreakPlacementInfo) => void;
}

interface AdWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      AdMob?: AdMobPluginLike;
    };
  };
  adBreak?: (config: AdBreakConfig) => void;
}

const DEFAULT_ANDROID_TEST_REWARDED_UNIT =
  'ca-app-pub-3940256099942544/5224354917';

let adMobInitialized = false;

function getEnvString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getResolvedAdConfig(options?: RewardAdOptions): {
  adUnitId: string;
  isTesting: boolean;
  placementName: string;
} {
  const envUnitId = getEnvString(import.meta.env.VITE_ADMOB_REWARDED_AD_UNIT_ID);
  const envTesting = getEnvString(import.meta.env.VITE_ADMOB_TESTING);
  const isTesting =
    options?.isTesting !== undefined
      ? options.isTesting
      : envTesting.toLowerCase() !== 'false';

  const requestedUnit = getEnvString(options?.adUnitId);
  const adUnitId =
    requestedUnit ||
    envUnitId ||
    (isTesting ? DEFAULT_ANDROID_TEST_REWARDED_UNIT : '');

  return {
    adUnitId,
    isTesting,
    placementName: options?.placementName || 'verdant_reward',
  };
}

async function showNativeAdMobRewarded(
  plugin: AdMobPluginLike,
  adUnitId: string,
  isTesting: boolean
): Promise<RewardAdResult> {
  if (!adUnitId || !plugin.prepareRewardVideoAd || !plugin.showRewardVideoAd) {
    return 'fallback';
  }

  try {
    if (!adMobInitialized && plugin.initialize) {
      await plugin.initialize({
        initializeForTesting: isTesting,
      });
      adMobInitialized = true;
    }

    await plugin.prepareRewardVideoAd({
      adId: adUnitId,
      isTesting,
    });

    const reward = await plugin.showRewardVideoAd();
    return reward ? 'rewarded' : 'dismissed';
  } catch {
    return 'fallback';
  }
}

function showH5GamesRewarded(
  adBreakFn: (config: AdBreakConfig) => void,
  placementName: string
): Promise<RewardAdResult> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: RewardAdResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(result);
    };

    const timeoutId = window.setTimeout(() => {
      finish('fallback');
    }, 10000);

    try {
      adBreakFn({
        type: 'reward',
        name: placementName,
        beforeReward: (showAdFn) => {
          showAdFn();
        },
        adViewed: () => {
          finish('rewarded');
        },
        adDismissed: () => {
          finish('dismissed');
        },
        adBreakDone: (placementInfo) => {
          if (placementInfo?.breakStatus === 'viewed') {
            finish('rewarded');
          } else if (placementInfo?.breakStatus === 'dismissed') {
            finish('dismissed');
          } else {
            finish('fallback');
          }
        },
      });
    } catch {
      finish('fallback');
    }
  });
}

/**
 * Triggers a rewarded ad through the best available provider:
 * 1. Native Google AdMob via Capacitor (@capacitor-community/admob) when packaged for Google Play.
 * 2. Google AdSense H5 Games Ads (`window.adBreak`) when hosted on an approved web domain.
 * 3. Returns `'fallback'` in local/sandbox previews so the caller can run its built-in preview clip.
 */
export async function showRewardedAd(
  options?: RewardAdOptions
): Promise<RewardAdResult> {
  if (typeof window === 'undefined') {
    return 'fallback';
  }

  const adWindow = window as AdWindow;
  const { adUnitId, isTesting, placementName } = getResolvedAdConfig(options);

  const adMobPlugin = adWindow.Capacitor?.Plugins?.AdMob;
  if (adMobPlugin) {
    return showNativeAdMobRewarded(adMobPlugin, adUnitId, isTesting);
  }

  if (typeof adWindow.adBreak === 'function') {
    return showH5GamesRewarded(adWindow.adBreak, placementName);
  }

  return 'fallback';
}
