//! Motion, brand, and decoration: `DotCursor`, `DotMorph`, `DotText`,
//! `DotCounter`, `DotDissolve`, `DotMagnet`, `DotPageTransition`, `DotPoster`, `DotReadingProgress`, `DotReveal`, `DotScramble`, `DotTicker`, `DotTypography`,
//! `DotBorder`, `DotBurst`, `DotConstellation`, `DotDrawing`, `DotScroll`, `DotSpectrum`, `DotTrail`, `DotTransition`,
//! `DotField`, `DotSurface`, `DotVeil`, `DotStatus`, `DotShape`,
//! `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart`, `DotWave`, `Thread`, `VoiceRecorder`, `MotionToggle`,
//! `RevealGroup`, `ScrollReveal`, `VisualEffect`, `Marquee`, `Parallax`, `ViewProgress`,
//! `MotionGroup`, `TextRoll`, `SplitText`, `AnimatedNumber`, `Backdrop`, `Graphic`, `AnimatedLogo`,
//! `AnimatedPortrait`, `Illustration`, and the deprecated `Particles`.
//!
//! These components share classes, data attributes, and CSS properties with
//! `@santi020k/lumen-react`. Behavior that needs browser observers (scroll reveals, counting
//! numbers, list motion, dot canvases and thread lines) runs on web and webviews. Dioxus Native shows the final state.

mod animated_number;
mod decoration;
mod dot_canvas;
mod dot_chart;
mod dot_flow;
mod dot_globe;
#[rustfmt::skip]
mod dot_globe_places;
mod dot_image;
mod dot_progress;
mod dot_status;
mod dot_wave;
mod dots;
mod effects;
#[rustfmt::skip]
mod illustration_data;
mod list;
mod marquee;
mod motion_toggle;
mod particles;
mod reveal;
mod scroll;
mod shared;
mod split_text;
mod text_roll;
mod thread;
mod transition;
mod voice_recorder;

pub(crate) use dot_canvas::{DotCanvas, use_dot_canvas};
pub(crate) use list::{ListMotion, use_list_motion};
pub(crate) use transition::transition_attributes;

pub use animated_number::{AnimatedNumber, AnimatedNumberProps};
// `AnimatedPortrait` stays available for the rest of Lumen 7.
#[allow(deprecated)]
pub use decoration::AnimatedPortrait;
pub use decoration::{
    AnimatedLogo, AnimatedLogoAnimation, AnimatedLogoProps, AnimatedPortraitProps, Backdrop,
    BackdropIntensity, BackdropProps, BackdropTone, BackdropVariant, Graphic, GraphicProps,
    GraphicSize, GraphicTone, GraphicVariant, Illustration, IllustrationProps, IllustrationSize,
    IllustrationTone,
};
pub use dot_chart::{DotChart, DotChartItem, DotChartProps};
pub use dot_flow::{DotFlow, DotFlowItem, DotFlowProps, DotFlowStatus};
pub use dot_globe::{
    DotGlobe, DotGlobeLabels, DotGlobePlace, DotGlobeProps, DotGlobeRoute, DotGlobeRouteStatus,
};
pub use dot_image::{DotImage, DotImageProps, DotImageVariant};
pub use dot_progress::{DotProgress, DotProgressProps};
pub use dot_status::{
    DotStatus, DotStatusPattern, DotStatusProps, DotStatusSize, DotStatusState, DotStatusTone,
};
pub use dot_wave::{DotWave, DotWaveLabels, DotWavePreload, DotWaveProps};
pub use dots::{
    AnimationTimeline, AnimationTimelineProps, CanvasToolbar, CanvasToolbarProps, DotAudio,
    DotAudioProps, DotGeometry, DotGeometryProps, DotGradient, DotGradientProps, DotIllustration,
    DotIllustrationProps, DotPhysics, DotPhysicsProps, DotScene, DotSceneProps, DotSequence,
    DotSequenceProps, DotSignature, DotSignatureProps, GradientEditor, GradientEditorProps,
    KeyframeEditor, KeyframeEditorProps, PresetGallery, PresetGalleryProps,
};
pub use dots::{
    DotBorder, DotBorderProps, DotBurst, DotBurstProps, DotConstellation, DotConstellationProps,
    DotCounter, DotCounterProps, DotCursor, DotCursorProps, DotDensity, DotDissolve,
    DotDissolveProps, DotDrawing, DotDrawingProps, DotField, DotFieldPattern, DotFieldProps,
    DotMagnet, DotMagnetProps, DotMorph, DotMorphProps, DotPageTransition, DotPageTransitionProps,
    DotPoster, DotPosterProps, DotReadingProgress, DotReadingProgressProps, DotReveal,
    DotRevealProps, DotScramble, DotScrambleProps, DotScroll, DotScrollProps, DotShape,
    DotShapeProps, DotSpectrum, DotSpectrumProps, DotSurface, DotSurfaceProps, DotSurfaceStatus,
    DotText, DotTextProps, DotTextReveal, DotTicker, DotTickerProps, DotTone, DotTrail,
    DotTrailProps, DotTransition, DotTransitionProps, DotTypography, DotTypographyProps, DotVeil,
    DotVeilLabels, DotVeilProps,
};
pub use effects::{
    MotionGroup, MotionGroupDuration, MotionGroupProps, VisualEffect, VisualEffectProps,
    VisualEffectVariant,
};
pub use illustration_data::IllustrationVariant;
pub use marquee::{
    Marquee, MarqueeDirection, MarqueeGap, MarqueeOutline, MarqueeProps, MarqueeSpeed,
};
pub use motion_toggle::{
    MotionToggle, MotionToggleController, MotionToggleProps, use_motion_toggle,
};
// `Particles` stays available for the rest of Lumen 7.
#[allow(deprecated)]
pub use particles::{Particles, ParticlesDensity, ParticlesProps};
pub use reveal::{
    RevealAnimation, RevealDistance, RevealGroup, RevealGroupProps, ScrollReveal, ScrollRevealProps,
};
pub use scroll::{Parallax, ParallaxProps, ViewProgress, ViewProgressProps, ViewProgressRange};
pub use shared::MotionDuration;
pub use split_text::{SplitText, SplitTextBy, SplitTextElement, SplitTextProps, SplitTextTrigger};
pub use text_roll::{TextRoll, TextRollMode, TextRollProps};
pub use thread::{Thread, ThreadMotion, ThreadProps, ThreadVariant};
pub use voice_recorder::{VoiceRecorder, VoiceRecorderProps};
