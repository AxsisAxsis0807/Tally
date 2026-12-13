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
 fx_fade: ['フェード','Fade','페이드','淡出','Desvanecer'],

 // U11 counter / end conditions
 ct_main: ['メインカウンター','Main counter','주 카운터','主计数器','Contador principal'],
 ct_sub: ['サブカウンター','Secondary counter','보조 카운터','副计数器','Contador secundario'],
 ct_mainGoal: ['メインの目標値','Main goal','주 목표값','主目标值','Meta principal'],
 ct_subGoal: ['サブの目標値','Secondary goal','보조 목표값','副目标值','Meta secundaria'],
 ct_subEnabled: ['サブを表示','Show secondary','보조 표시','显示副计数器','Mostrar secundario'],
 ct_side: ['サブの位置','Secondary position','보조 위치','副计数器位置','Posición secundaria'],
 ct_panel: ['操作パネル','Control panel','조작 패널','操作面板','Panel de control'],
 ct_endCondition: ['終了条件','End condition','종료 조건','结束条件','Condición de fin'],
 ct_endHint: ['見本です。判定は次フェーズで接続します。','Sample only. Judgement connects in Phase 2.','예시입니다. 판정은 다음 단계에서 연결합니다.','仅为示例。判定将在下一阶段接入。','Solo ejemplo. La lógica se conecta en la fase 2.'],
 ct_limits: ['制限','Limits','제한','限制','Límites'],
 ct_overGoal: ['目標超過を許可','Allow over goal','목표 초과 허용','允许超过目标','Permitir pasar la meta'],
 ct_negative: ['負数を許可','Allow negative','음수 허용','允许负数','Permitir negativos'],
 ct_decimals: ['小数を許可','Allow decimals','소수 허용','允许小数','Permitir decimales'],
 ct_resetConfirm: ['リセット前に確認','Confirm before reset','초기화 전 확인','重置前确认','Confirmar al reiniciar'],
 ct_limitsNote: ['初期値は未承認のため仮です。','Initial values are provisional and need approval.','초기값은 미승인 임시값입니다.','初始值为未批准临时值。','Los valores iniciales son provisionales.'],
 ct_note: ['名称・目標・操作パネルは通常画面の見本に反映されます。','Name, goal and panel update the normal-view preview.','이름·목표·조작 패널은 일반 화면 미리보기에 반영됩니다.','名称、目标与操作面板会反映到普通画面预览。','Nombre, meta y panel actualizan la vista previa.'],
 ct_sample: ['表示例','Sample value','표시 예시','显示示例','Valor de ejemplo'],
 end_either: ['どちらか','Either counter','둘 중 하나','任一条件','Cualquiera'],
 end_mainOnly: ['メインのみ','Main only','주 카운터만','仅主计数器','Solo principal'],
 end_subOnly: ['サブのみ','Secondary only','보조만','仅副计数器','Solo secundario'],
 end_both: ['両方','Both','둘 다','两者','Ambos'],
 end_none: ['なし（終了しない）','None (no ending)','없음(종료 안 함)','无（不结束）','Ninguno (sin fin)'],

 // U11 checkpoints
 cp_enabled: ['チェックポイントを使う','Enable checkpoints','체크포인트 사용','启用检查点','Usar hitos'],
 cp_auto: ['自動チェックポイント','Automatic checkpoints','자동 체크포인트','自动检查点','Hitos automáticos'],
 cp_interval: ['一定間隔（%）','Interval (%)','일정 간격 (%)','固定间隔（%）','Intervalo (%)'],
 cp_intervalHint: ['見本値','Sample value','예시값','示例值','Valor de ejemplo'],
 cp_manual: ['手動チェックポイント','Manual checkpoints','수동 체크포인트','手动检查点','Hitos manuales'],
 cp_value: ['数値','Value','숫자','数值','Valor'],
 cp_label: ['名称','Label','이름','名称','Etiqueta'],
 cp_add: ['追加','Add','추가','添加','Añadir'],
 cp_empty: ['手動チェックポイントはありません。','No manual checkpoints.','수동 체크포인트가 없습니다.','没有手动检查点。','No hay hitos manuales.'],
 cp_note: ['見本です。達成判定と記録は次フェーズで実装します。','Sample only. Achievements and records come in Phase 2.','예시입니다. 달성 판정과 기록은 다음 단계입니다.','仅为示例。达成判定与记录将在下一阶段实现。','Solo ejemplo. La lógica y los registros llegan en la fase 2.'],

 // U11 timer
 tm_show: ['タイマーを表示','Show timer','타이머 표시','显示计时器','Mostrar temporizador'],
 tm_position: ['タイマー位置','Timer position','타이머 위치','计时器位置','Posición del temporizador'],
 tm_autoStart: ['最初の操作で自動開始','Start on first count','첫 조작에 자동 시작','首次操作自动开始','Iniciar al primer conteo'],
 tm_elapsed: ['経過時間を表示','Show elapsed time','경과 시간 표시','显示经过时间','Mostrar tiempo'],
 tm_splits: ['チェックポイント時間','Checkpoint times','체크포인트 시간','检查点时间','Tiempos de hitos'],
 tm_note: ['開始・停止・記録は次フェーズで動作します。','Start, stop and records work in Phase 2.','시작·정지·기록은 다음 단계에서 작동합니다.','开始、停止与记录将在下一阶段运行。','Inicio, parada y registros en la fase 2.'],

 // U11 statistics
 st_enabled: ['統計を表示','Show statistics','통계 표시','显示统计','Mostrar estadísticas'],
 st_items: ['統計項目','Statistic items','통계 항목','统计项目','Elementos'],
 st_show: ['表示','Show','표시','显示','Mostrar'],
 st_up: ['上へ','Move up','위로','上移','Subir'],
 st_down: ['下へ','Move down','아래로','下移','Bajar'],
 st_note: ['各項目の値は通常画面の見本です。計算は次フェーズです。','Values are samples; calculation comes in Phase 2.','각 항목 값은 예시이며 계산은 다음 단계입니다.','各项数值为示例，计算在下一阶段实现。','Los valores son ejemplos; el cálculo llega en la fase 2.'],
 st_winRate: ['勝率','Win rate','승률','胜率','Victorias %'],
 st_totalMatches: ['総試合数','Total matches','총 경기 수','总场数','Partidas totales'],
 st_winsPerHour: ['1時間あたりの勝利数','Wins per hour','시간당 승리 수','每小时胜利数','Victorias por hora'],
 st_eta: ['目標までの予想時間','Est. time to goal','목표까지 예상 시간','预计达成时间','Tiempo estimado'],
 st_remaining: ['目標までの残り数','Remaining to goal','목표까지 남은 수','距目标剩余','Restante a la meta'],
 st_avgMatch: ['平均試合時間','Average match time','평균 경기 시간','平均对局时长','Tiempo medio'],
 st_rpPerHour: ['1時間あたりのRP増減','RP per hour','시간당 RP 증감','每小时 RP 变化','RP por hora'],
 st_winStreak: ['現在連勝数','Current win streak','현재 연승','当前连胜','Racha actual'],
 st_bestStreak: ['最高連勝数','Best win streak','최고 연승','最高连胜','Mejor racha'],

 // U11 operation lock
 lk_reset: ['リセットをロック','Lock reset','초기화 잠금','锁定重置','Bloquear reinicio'],
 lk_direct: ['数値直接編集をロック','Lock direct value edit','직접 숫자 편집 잠금','锁定直接编辑数值','Bloquear edición directa'],
 lk_goal: ['目標変更をロック','Lock goal changes','목표 변경 잠금','锁定目标修改','Bloquear cambio de meta'],
 lk_preset: ['プリセット切替をロック','Lock preset switching','프리셋 전환 잠금','锁定预设切换','Bloquear cambio de preajuste'],
 lk_design: ['デザイン・配置をロック','Lock design and layout','디자인·배치 잠금','锁定设计与布局','Bloquear diseño y diseño de pantalla'],
 lk_shortcuts: ['ショートカット変更をロック','Lock shortcut changes','단축키 변경 잠금','锁定快捷键修改','Bloquear atajos'],
 lk_note: ['見本です。ロックの実効は次フェーズです。通常の増減は常に許可されます。','Sample only. Enforcement comes in Phase 2; normal counting stays allowed.','예시입니다. 잠금은 다음 단계이며 일반 증감은 항상 허용됩니다.','仅为示例。锁定将在下一阶段生效；通常增减始终可用。','Solo ejemplo. El bloqueo llega en la fase 2; el conteo normal sigue permitido.'],

 // U12 general display
 ds_note: ['通常画面の見本に反映されます。配信専用画面の設定は別です。','Applies to the normal-view preview. Broadcast settings are separate.','일반 화면 미리보기에 적용됩니다. 방송 설정은 별도입니다.','应用到普通画面预览。直播设置另行处理。','Se aplica a la vista previa normal. La emisión es aparte.'],
 ds_background: ['背景','Background','배경','背景','Fondo'],
 ds_backgroundHint: ['チェッカーは透過の見本で、配信には描画されません。','The checker marks transparency and is never drawn in a broadcast.','체커는 투명 예시이며 방송에는 그리지 않습니다.','棋格仅表示透明，不会用于直播画面。','El damero indica transparencia y no se emite.'],
 bg_normal: ['通常','Normal','일반','正常','Normal'],
 bg_transparent: ['透明','Transparent','투명','透明','Transparente'],
 bg_green: ['緑','Green','초록','绿色','Verde'],
 bg_blue: ['青','Blue','파랑','蓝色','Azul'],
 ds_align: ['表示位置','Content position','표시 위치','显示位置','Posición del contenido'],
 align_left: ['左','Left','왼쪽','左','Izquierda'],
 align_center: ['中央','Center','가운데','居中','Centro'],
 align_right: ['右','Right','오른쪽','右','Derecha'],
 ds_panel: ['パネル','Panel','패널','面板','Panel'],
 ds_panelShow: ['パネル背景を表示','Show panel background','패널 배경 표시','显示面板背景','Mostrar fondo del panel'],
 ds_panelOpacity: ['パネル不透明度','Panel opacity','패널 불투명도','面板不透明度','Opacidad del panel'],
 ds_spacing: ['余白・間隔','Spacing','여백·간격','边距与间距','Espaciado'],
 ds_paddingY: ['上下の余白','Vertical margin','상하 여백','上下边距','Margen vertical'],
 ds_paddingX: ['左右の余白','Horizontal margin','좌우 여백','左右边距','Margen horizontal'],
 ds_gap: ['要素の間隔','Element gap','요소 간격','元素间距','Separación'],
 ds_auto: ['0 は自動です。','0 means automatic.','0은 자동입니다.','0 表示自动。','0 significa automático.'],
 ds_text: ['文字','Text','글자','文字','Texto'],
 ds_textShadow: ['文字の影（全体）','Text shadow (global)','글자 그림자 (전체)','文字阴影（全局）','Sombra del texto (global)'],
 ds_textHint: ['項目別の影を設定した場合はそちらが優先されます。','A per-element shadow takes priority.','항목별 그림자가 있으면 그것이 우선입니다.','单项阴影优先。','La sombra por elemento tiene prioridad.']
};
export function settingsLabel(lang, key) {
 if (!Object.hasOwn(rows, key)) return null;
 const index = LANGS.indexOf(lang);
 return rows[key][index < 0 ? 1 : index];
}
export const settingsKeys = Object.keys(rows);
