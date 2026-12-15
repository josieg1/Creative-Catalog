import type { CatalogVocabularyGroup } from "./catalog-vocabulary";

export type CatalogValueDecision =
  | { group: CatalogVocabularyGroup; value: string; decision: "map"; target: string }
  | { group: CatalogVocabularyGroup; value: string; decision: "add"; target: string }
  | { group: CatalogVocabularyGroup; value: string; decision: "keep" };

type Group = CatalogVocabularyGroup;
type DecisionInput = CatalogValueDecision;

function mapped(group: Group, pairs: Array<[value: string, target: string]>): DecisionInput[] {
  return pairs.map(([value, target]) => ({ group, value, decision: "map", target }));
}

function added(group: Group, pairs: Array<[value: string, target: string]>): DecisionInput[] {
  return pairs.map(([value, target]) => ({ group, value, decision: "add", target }));
}

function kept(group: Group, values: string[]): DecisionInput[] {
  return values.map((value) => ({ group, value, decision: "keep" }));
}

/**
 * Decisions for the 130 unmapped facet values present in the reviewed
 * production catalog snapshot. "Keep" means intentionally distinct and
 * preserved as-is; it does not add the value to the shared vocabulary.
 */
export const catalogValueReviewDecisions: DecisionInput[] = [
  ...mapped("format", [
    ["Image restoration", "Tool"],
    ["Interactive shader", "Tool"],
    ["Interactive type", "Tool"],
    ["Particle simulation", "Generator"],
    ["Visual search engine", "Tool"],
  ]),
  ...added("format", [["Printable templates", "Template"]]),
  ...mapped("medium", [
    ["Advertising", "Print"],
    ["Books", "Print"],
    ["Code", "Digital"],
    ["Color", "Digital"],
    ["Motion", "Film & Video"],
    ["Periodicals", "Print"],
  ]),
  ...kept("medium", ["Glass"]),
  ...mapped("topic", [
    ["culture", "Visual Research"],
    ["abstract visuals", "Visual Research"],
    ["MIDI", "Music"],
    ["beer", "Food"],
    ["decor", "Architecture & Interiors"],
    ["fireworks", "Packaging"],
    ["glassmaking", "Glass"],
    ["health", "Science & Technology"],
    ["hospitality", "Architecture & Interiors"],
    ["mechanical design", "Product Design"],
    ["monochrome", "Color"],
    ["2D animation", "Animation"],
    ["3D animation", "Animation"],
    ["art supplies", "Packaging"],
    ["audio editing", "Music"],
    ["badges", "Ephemera"],
    ["bioluminescence", "Nature & Landscape"],
    ["business", "Brand Identity"],
    ["cereal boxes", "Packaging"],
    ["cinematography", "Film & Moving Image"],
    ["collectible artworks", "Art"],
    ["comics", "Illustration"],
    ["communication", "Digital Interfaces"],
    ["computer art", "Art"],
    ["consumer goods", "Product Design"],
    ["coupons", "Ephemera"],
    ["crate labels", "Packaging"],
    ["currency", "Ephemera"],
    ["decorative arts", "Art"],
    ["design education", "Design"],
    ["design system", "Design"],
    ["die cuts", "Paper Goods"],
    ["digital", "Creative Tools"],
    ["digital assets", "3D"],
    ["digital culture", "Visual Research"],
    ["digital painting", "Illustration"],
    ["dining", "Food"],
    ["documentary films", "Film & Moving Image"],
    ["endpapers", "Print & Publishing"],
    ["entertainment", "Play & Childhood"],
    ["exhibitions", "Exhibition Design"],
    ["film reviews", "Film & Moving Image"],
    ["food drink", "Food"],
    ["geometric art", "Generative Art"],
    ["gradient design", "Color"],
    ["halftone", "Graphic Design"],
    ["history", "Art History"],
    ["holiday", "Ephemera"],
    ["home goods", "Architecture & Interiors"],
    ["household goods", "Product Design"],
    ["identity", "Brand Identity"],
    ["interactive learning", "Music"],
    ["judicial art", "Art History"],
    ["lottery", "Ephemera"],
    ["magazine covers", "Print & Publishing"],
    ["mandala", "Pattern & Texture"],
    ["manufacturing", "Product Design"],
    ["material culture", "Print Culture"],
    ["mathematical art", "Generative Art"],
    ["mazes", "Games"],
    ["medicine", "Science & Technology"],
    ["milk caps", "Ephemera"],
    ["mockups", "Product Design"],
    ["mother", "Design Studios"],
    ["mother design", "Design Studios"],
    ["nightlife", "Club Culture"],
    ["office supplies", "Paper Goods"],
    ["participatory art", "Interactive Art"],
    ["personal care", "Product Design"],
    ["pharmacy", "Packaging"],
    ["philately", "Print Culture"],
    ["pop culture", "Visual Research"],
    ["postal service", "Print Culture"],
    ["posters", "Graphic Design"],
    ["public art", "Art"],
    ["punk", "Music"],
    ["radio", "Broadcast Design"],
    ["sculpture and objects", "Sculpture"],
    ["shape design", "Graphic Design"],
    ["shopping", "Design"],
    ["social history", "Art History"],
    ["space flight", "Science & Technology"],
    ["stenciling", "Graphic Design"],
    ["stereograms", "Generative Art"],
    ["stickers", "Paper Goods"],
    ["storefronts", "Architecture & Interiors"],
    ["strategy", "Design"],
    ["subtitles", "Typography"],
    ["svg", "Vector Graphics"],
    ["text", "Symbols & Language"],
    ["Time Based Art", "Time-Based Art"],
    ["Time-based art", "Time-Based Art"],
    ["tobacco", "Ephemera"],
    ["transit design", "Travel & Transit"],
    ["tumblr", "Web Design"],
    ["type history", "Typography"],
    ["valentines", "Paper Goods"],
    ["wrestling", "Sports & Movement"],
  ]),
  ...added("topic", [
    ["club culture", "Club Culture"],
    ["geometry", "Geometry"],
    ["graffiti", "Graffiti"],
    ["sculpture", "Sculpture"],
    ["street culture", "Street Culture"],
  ]),
  ...kept("topic", [
    "bc",
    "commerce",
    "content",
    "crafts",
    "daily junk",
    "feminism",
    "festival",
    "horror",
    "luxury",
    "memory",
    "origami",
    "politics",
    "science fiction",
    "vancouver",
  ]),
];

const decisionLookup = new Map(
  catalogValueReviewDecisions.map((entry) => [`${entry.group}\u0000${entry.value.toLowerCase()}`, entry]),
);

export function catalogValueDecision(group: Group, value: string): DecisionInput | undefined {
  return decisionLookup.get(`${group}\u0000${value.trim().replace(/\s+/g, " ").toLowerCase()}`);
}
