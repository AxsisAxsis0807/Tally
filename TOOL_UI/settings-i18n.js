// Labels for Tally-only settings pages. Order: ja, en, ko, zh, es.
const LANGS = ['ja','en','ko','zh','es'];
const rows = {
 tallyAnimationTitle: [
  'Tally演出（アニメーション）','Tally effects (animation)','Tally 연출 (애니메이션)','Tally 演出（动画）','Efectos de Tally (animación)'
 ],
 anim_note: [
  '数値・ゲージ・達成・失敗の演出を個別に調整します。記録や判定は変わりません。',
  'Adjust each effect separately. Records and results do not change.',
  '숫자·게이지·달성·실패 연출을 개별 조정합니다. 기록과 판정은 바뀌지 않습니다.',
  '分别调整数值、进度条、达成与失败效果。不会改变记录或判定。',
  'Ajusta cada efecto por separado. Los registros y resultados no cambian.'
 ],
 anim_valueChange: ['数値の増減','Value change','숫자 증감','数值增减','Cambio de valor'],
 anim_gauge: ['ゲージの伸縮','Gauge motion','게이지 변화','进度条变化','Movimiento del indicador'],
 anim_checkpoint: ['段階達成','Checkpoint','단계 달성','阶段达成','Hito'],
 anim_goal: ['最終達成','Final goal','최종 달성','最终达成','Meta final'],
 anim_failure: ['失敗','Failure','실패','失败','Fallo'],
 anim_enabled: ['演出を表示','Show effect','연출 표시','显示效果','Mostrar efecto'],
 anim_type: ['種類','Type','종류','类型','Tipo'],
 anim_speed: ['速度（倍）','Speed (×)','속도 (배)','速度（倍）','Velocidad (×)'],
 anim_duration: ['継続時間（ms）','Duration (ms)','지속 시간 (ms)','持续时长（ms）','Duración (ms)'],
 anim_intensity: ['強度','Intensity','강도','强度','Intensidad'],
 anim_color: ['演出色','Effect color','연출 색상','效果颜色','Color del efecto'],
 anim_preview: ['プレビュー再生','Play preview','미리보기 재생','播放预览','Reproducir vista previa'],
 anim_reset: ['この演出を初期化','Reset this effect','이 연출 초기화','重置此效果','Restablecer este efecto'],
 anim_no_preview: [
  '通常画面のプレビューが見つかりません。',
  'No normal-view preview is mounted.',
  '일반 화면 미리보기가 없습니다.',
  '未找到普通画面预览。',
  'No hay vista previa montada.'
 ],
 fx_none: ['なし','None','없음','无','Ninguno'],
 fx_pop: ['ポップ','Pop','팝','弹跳','Pop'],
 fx_slide: ['スライド','Slide','슬라이드','滑入','Deslizar'],
 fx_flash: ['フラッシュ','Flash','플래시','闪烁','Destello'],
 fx_smooth: ['なめらか','Smooth','부드럽게','平滑','Suave'],
 fx_overshoot: ['弾む','Overshoot','탄성','回弹','Rebote'],
 fx_pulse: ['パルス','Pulse','펄스','脉冲','Pulso'],
 fx_ripple: ['波紋','Ripple','파문','涟漪','Onda'],
 fx_glow: ['発光','Glow','발광','发光','Brillo'],
 fx_confetti: ['紙吹雪','Confetti','꽃가루','纸屑','Confeti'],
 fx_burst: ['バースト','Burst','버스트','爆发','Estallido'],
 fx_shake: ['振動','Shake','흔들림','震动','Sacudida'],
 fx_fade: ['フェード','Fade','페이드','淡出','Desvanecer']
};
export function settingsLabel(lang, key) {
 if (!Object.hasOwn(rows, key)) return null;
 const index = LANGS.indexOf(lang);
 return rows[key][index < 0 ? 1 : index];
}
export const settingsKeys = Object.keys(rows);
