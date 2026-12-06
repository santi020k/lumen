//! Motion, brand, and decoration: `Particles`, `RevealGroup`, `ScrollReveal`, `VisualEffect`,
//! `Marquee`, `Parallax`, `ViewProgress`, `MotionGroup`, `TextRoll`, `SplitText`,
//! `AnimatedNumber`, `Backdrop`, `Graphic`, `AnimatedLogo`, `AnimatedPortrait`, and
//! `Illustration`.
//!
//! Lumen's motion is CSS-driven: these components render the same classes, data attributes, and
//! custom properties as `@santi020k/lumen-react`, and Lumen's stylesheet animates them. Behavior
//! that needs browser observers (scroll reveals, counting numbers, the spotlight) runs on the web
//! and desktop renderers and degrades to the static, fully visible state on Dioxus Native.

mod animated_number;
mod decoration;
mod effects;
#[rustfmt::skip]
mod illustration_data;
mod marquee;
mod particles;
mod reveal;
mod scroll;
mod shared;
mod split_text;
mod text_roll;

pub use animated_number::{AnimatedNumber, AnimatedNumberProps};
pub use decoration::{
    AnimatedLogo, AnimatedLogoAnimation, AnimatedLogoProps, AnimatedPortrait,
    AnimatedPortraitProps, Backdrop, BackdropIntensity, BackdropProps, BackdropTone,
    BackdropVariant, Graphic, GraphicProps, GraphicSize, GraphicTone, GraphicVariant, Illustration,
    IllustrationProps, IllustrationSize, IllustrationTone,
};
pub use effects::{
    MotionGroup, MotionGroupDuration, MotionGroupProps, VisualEffect, VisualEffectProps,
    VisualEffectVariant,
};
pub use illustration_data::IllustrationVariant;
pub use marquee::{
    Marquee, MarqueeDirection, MarqueeGap, MarqueeOutline, MarqueeProps, MarqueeSpeed,
};
pub use particles::{Particles, ParticlesDensity, ParticlesProps};
pub use reveal::{
    RevealAnimation, RevealDistance, RevealGroup, RevealGroupProps, ScrollReveal, ScrollRevealProps,
};
pub use scroll::{Parallax, ParallaxProps, ViewProgress, ViewProgressProps, ViewProgressRange};
pub use shared::MotionDuration;
pub use split_text::{SplitText, SplitTextBy, SplitTextElement, SplitTextProps, SplitTextTrigger};
pub use text_roll::{TextRoll, TextRollMode, TextRollProps};
