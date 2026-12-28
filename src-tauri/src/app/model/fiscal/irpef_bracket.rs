use serde::Serialize;

/// One progressive IRPEF income bracket; `upper` is `None` for the top open-ended bracket.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct IrpefBracket {
    pub lower: f64,
    pub upper: Option<f64>,
    pub rate: f64,
}
