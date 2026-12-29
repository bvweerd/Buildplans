// What the designs for a small cheese dairy share: the weight of a cheese, its colour and the timber it lies on.

/** Weight (kg) of a round cheese, diameter and height in mm; young cheese ± 1.08 kg/l. */
export const cheeseKg = (d, h) => (Math.PI / 4) * d * d * h * 1.08e-6;
export const CHEESE = '#e3b341', STEEL = '#c3c8cc', RUBBER = '#33383c';
/** Boards that touch cheese: said the same way everywhere. */
export const PLANK_REMARK = 'planed on all sides, untreated; round over the edges';
export const FOOD_WOOD = 'Leave timber that touches cheese bare: no oil, varnish or treated wood. Brush the planks with hot water and a little soda, rinse, and dry them fully (sun or a warm room) before they go back.';
