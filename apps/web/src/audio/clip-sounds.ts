import {
  clipSound,
  oneOfSound,
  spokenClipSound,
  type ClipSound,
  type OneOfSound,
} from './sound-player.js';
import caoUrl from './clips/game-over-cao.mp3';
import aiyoUrl from './clips/game-over-aiyo.mp3';
import zougouUrl from './clips/game-over-zougou.mp3';
import kaoCantoneseUrl from './clips/game-over-kao.mp3';
import kaoMandarinUrl from './clips/game-over-kao-cmn.mp3';
import woquUrl from './clips/game-over-woqu-cmn.mp3';
import diuUrl from './clips/game-over-diu-yue.mp3';
import diuLongUrl from './clips/game-over-diu-long-yue.mp3';
import canUrl from './clips/game-over-can-cmn.mp3';
import aiMandarinUrl from './clips/game-over-ai-cmn.mp3';
import aaiCantoneseUrl from './clips/game-over-aai-yue.mp3';
import yunUrl from './clips/game-over-yun-cmn.mp3';
import wanleUrl from './clips/game-over-wanle-cmn.mp3';
import sileUrl from './clips/game-over-sile-cmn.mp3';
import seilaaUrl from './clips/game-over-seilaa-yue.mp3';
import tianaUrl from './clips/game-over-tiana-cmn.mp3';
import wanSuiUrl from './clips/wan-sui.mp3';
import huatFaatUrl from './clips/huat-faat.mp3';
import huatFaUrl from './clips/huat-fa.mp3';
import huatFacaiUrl from './clips/huat-facai.mp3';
import huatHokkienFirstUrl from './clips/cheer-huat-hokkien-cut-1.mp3';
import huatHokkienSecondUrl from './clips/cheer-huat-hokkien-cut-2.mp3';
import ongLaiHakuUrl from './clips/cheer-ong-lai-haku4065.mp3';
import ongLaiAkamycocoUrl from './clips/cheer-ong-lai-akamycoco.mp3';
import chinHoUrl from './clips/cheer-chin-ho-haku4065.mp3';
import hoTeochewUrl from './clips/cheer-ho-teochew-assassas77.mp3';
import chaiSinUrl from './clips/cheer-chai-sin-nan-1.mp3';
import lihaiUrl from './clips/cheer-lihai-cmn.mp3';
import gongxiUrl from './clips/cheer-gongxi-cmn.mp3';
import bangUrl from './clips/cheer-bang-cmn.mp3';
import gungheiFaatcoiUrl from './clips/cheer-gunghei-faatcoi-yue.mp3';
import zengUrl from './clips/cheer-zeng-yue.mp3';
import cheerXinnianKuaileYueUrl from './clips/cheer-xinnian-kuaile-yue.mp3';
import cheerYifanFengshunYueUrl from './clips/cheer-yifan-fengshun-yue.mp3';
import cheerGungheiYueUrl from './clips/cheer-gunghei-yue.mp3';
import cheerFaatdaatYueUrl from './clips/cheer-faatdaat-yue.mp3';
import cheerFaatcoiYueUrl from './clips/cheer-faatcoi-yue.mp3';
import cheerHanguenYueUrl from './clips/cheer-hanguen-yue.mp3';
import cheerPingonYueUrl from './clips/cheer-pingon-yue.mp3';
import cheerGatseongYueUrl from './clips/cheer-gatseong-yue.mp3';
import cheerSeonleiYueUrl from './clips/cheer-seonlei-yue.mp3';
import cheerHingwongYueUrl from './clips/cheer-hingwong-yue.mp3';
import cheerFukheiYueUrl from './clips/cheer-fukhei-yue.mp3';
import cheerSingleiYueUrl from './clips/cheer-singlei-yue.mp3';
import cheerChenggongCmnUrl from './clips/cheer-chenggong-cmn.mp3';
import cheerKaixinCmnUrl from './clips/cheer-kaixin-cmn.mp3';
import cheerXingfuCmnUrl from './clips/cheer-xingfu-cmn.mp3';
import cheerShunliCmnUrl from './clips/cheer-shunli-cmn.mp3';
import cheerSinChhunNanUrl from './clips/cheer-sin-chhun-nan.mp3';
import cheerPoUnNanUrl from './clips/cheer-po-un-nan.mp3';
import gameOverDousiYueUrl from './clips/game-over-dousi-yue.mp3';
import gameOverSibaaiYueUrl from './clips/game-over-sibaai-yue.mp3';
import gameOverHoseikYueUrl from './clips/game-over-hoseik-yue.mp3';
import gameOverSatmongYueUrl from './clips/game-over-satmong-yue.mp3';
import gameOverNaangwoYueUrl from './clips/game-over-naangwo-yue.mp3';
import gameOverYunwongYueUrl from './clips/game-over-yunwong-yue.mp3';
import gameOverLaapsaapYueUrl from './clips/game-over-laapsaap-yue.mp3';
import gameOverShibaiCmnUrl from './clips/game-over-shibai-cmn.mp3';
import gameOverShangxinCmnUrl from './clips/game-over-shangxin-cmn.mp3';
import gameOverShuCmnUrl from './clips/game-over-shu-cmn.mp3';
import gameOverMafanCmnUrl from './clips/game-over-mafan-cmn.mp3';
import wrongMatchFanshuCmnUrl from './clips/wrong-match-fanshu-cmn.mp3';
import woodKnockUrl from './clips/wood-knock.mp3';

export const BAD_SOUND: OneOfSound = oneOfSound([
  spokenClipSound(caoUrl, '操'),
  spokenClipSound(aiyoUrl, '哎哟'),
  spokenClipSound(zougouUrl, '糟糕'),
  spokenClipSound(kaoCantoneseUrl, '靠'),
  spokenClipSound(kaoMandarinUrl, '靠'),
  spokenClipSound(woquUrl, '我去'),
  spokenClipSound(diuUrl, '屌'),
  spokenClipSound(diuLongUrl, '屌'),
  spokenClipSound(canUrl, '惨'),
  spokenClipSound(aiMandarinUrl, '唉'),
  spokenClipSound(aaiCantoneseUrl, '唉'),
  spokenClipSound(yunUrl, '晕'),
  spokenClipSound(wanleUrl, '完了'),
  spokenClipSound(sileUrl, '死了'),
  spokenClipSound(seilaaUrl, '死啦'),
  spokenClipSound(tianaUrl, '天啊'),
  spokenClipSound(gameOverDousiYueUrl, '倒霉'),
  spokenClipSound(gameOverSibaaiYueUrl, '失敗'),
  spokenClipSound(gameOverHoseikYueUrl, '可惜'),
  spokenClipSound(gameOverSatmongYueUrl, '失望'),
  spokenClipSound(gameOverNaangwoYueUrl, '難過'),
  spokenClipSound(gameOverYunwongYueUrl, '冤枉'),
  spokenClipSound(gameOverLaapsaapYueUrl, '垃圾'),
  spokenClipSound(gameOverShibaiCmnUrl, '失败'),
  spokenClipSound(gameOverShangxinCmnUrl, '伤心'),
  spokenClipSound(gameOverShuCmnUrl, '输'),
  spokenClipSound(gameOverMafanCmnUrl, '麻烦'),
  spokenClipSound(wrongMatchFanshuCmnUrl, '番薯'),
]);

export const CHEER_SOUND: OneOfSound = oneOfSound([
  spokenClipSound(wanSuiUrl, '萬歲'),
  spokenClipSound(huatFaatUrl, '發'),
  spokenClipSound(huatFaUrl, '发'),
  spokenClipSound(huatFacaiUrl, '发财'),
  spokenClipSound(huatHokkienFirstUrl, '發'),
  spokenClipSound(huatHokkienSecondUrl, '發'),
  spokenClipSound(ongLaiHakuUrl, '旺來'),
  spokenClipSound(ongLaiAkamycocoUrl, '旺來'),
  spokenClipSound(chinHoUrl, '真好'),
  spokenClipSound(hoTeochewUrl, '好'),
  spokenClipSound(chaiSinUrl, '財神'),
  spokenClipSound(lihaiUrl, '厉害'),
  spokenClipSound(gongxiUrl, '恭喜'),
  spokenClipSound(bangUrl, '棒'),
  spokenClipSound(gungheiFaatcoiUrl, '恭喜發財'),
  spokenClipSound(zengUrl, '正'),
  spokenClipSound(cheerXinnianKuaileYueUrl, '新年快樂'),
  spokenClipSound(cheerYifanFengshunYueUrl, '一帆風順'),
  spokenClipSound(cheerGungheiYueUrl, '恭喜'),
  spokenClipSound(cheerFaatdaatYueUrl, '發達'),
  spokenClipSound(cheerFaatcoiYueUrl, '發財'),
  spokenClipSound(cheerHanguenYueUrl, '幸運'),
  spokenClipSound(cheerPingonYueUrl, '平安'),
  spokenClipSound(cheerGatseongYueUrl, '吉祥'),
  spokenClipSound(cheerSeonleiYueUrl, '順利'),
  spokenClipSound(cheerHingwongYueUrl, '興旺'),
  spokenClipSound(cheerFukheiYueUrl, '福氣'),
  spokenClipSound(cheerSingleiYueUrl, '勝利'),
  spokenClipSound(cheerChenggongCmnUrl, '成功'),
  spokenClipSound(cheerKaixinCmnUrl, '开心'),
  spokenClipSound(cheerXingfuCmnUrl, '幸福'),
  spokenClipSound(cheerShunliCmnUrl, '顺利'),
  spokenClipSound(cheerSinChhunNanUrl, '新春'),
  spokenClipSound(cheerPoUnNanUrl, '補運'),
]);

export const WOOD_KNOCK_SOUND: ClipSound = clipSound(woodKnockUrl, 1);
