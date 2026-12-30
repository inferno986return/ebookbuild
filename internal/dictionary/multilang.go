package dictionary

import (
	"archive/zip"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/inferno986return/ebookbuild/internal/db"
)

// MultiLangEntry represents a built-in dictionary entry tagged with its language & optional US/UK variant.
type MultiLangEntry struct {
	Word              string `json:"word"`
	Language          string `json:"language"` // en-GB, en-US, eo, fr, de, es, it, el, grc
	PartOfSpeech      string `json:"partOfSpeech"`
	Definition        string `json:"definition"`
	Variant           string `json:"variant,omitempty"`
	UnuaLibro         bool   `json:"unuaLibro,omitempty"`
	UniversalaVortaro bool   `json:"universalaVortaro,omitempty"`
	Category          string `json:"category,omitempty"`
}

var multiLangLexicon = []MultiLangEntry{
	// --- US vs UK English Split ---
	{Word: "colour", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'color' — visual property produced by light reflection or ink.", Variant: "US: color"},
	{Word: "color", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'colour' — visual property produced by light reflection or ink.", Variant: "UK: colour"},
	{Word: "centre", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'center' — middle point of a page, layout, or region.", Variant: "US: center"},
	{Word: "center", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'centre' — middle point of a page, layout, or region.", Variant: "UK: centre"},
	{Word: "catalogue", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'catalog' — systematic list of books, ISBNs, or publisher titles.", Variant: "US: catalog"},
	{Word: "catalog", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'catalogue' — systematic list of books, ISBNs, or publisher titles.", Variant: "UK: catalogue"},
	{Word: "licence", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK noun spelling (verb: 'license') — formal permission to embed a font or publish a work.", Variant: "US: license"},
	{Word: "license", Language: "en-US", PartOfSpeech: "noun/verb", Definition: "US spelling for both noun and verb — permission to embed a font or publish a work.", Variant: "UK noun: licence"},
	{Word: "honour", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'honor' — high respect, integrity, or distinction.", Variant: "US: honor"},
	{Word: "honor", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'honour' — high respect, integrity, or distinction.", Variant: "UK: honour"},
	{Word: "realise", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK (-ise) spelling of 'realize' (Oxford spelling uses '-ize').", Variant: "US/Oxford: realize"},
	{Word: "realize", Language: "en-US", PartOfSpeech: "verb", Definition: "US and Oxford spelling of 'realise' — to become fully aware of or bring into existence.", Variant: "UK: realise"},
	{Word: "italicise", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK spelling of 'italicize' — to set text in italic type (e.g. foreign loanwords).", Variant: "US/Oxford: italicize"},
	{Word: "italicize", Language: "en-US", PartOfSpeech: "verb", Definition: "US/Oxford spelling of 'italicise' — to set text in italic type.", Variant: "UK: italicise"},
	{Word: "programme", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a schedule, broadcast, or printed booklet (software uses 'program').", Variant: "US: program"},
	{Word: "grey", Language: "en-GB", PartOfSpeech: "adj/noun", Definition: "UK/Commonwealth spelling of 'gray'.", Variant: "US: gray"},
	{Word: "gray", Language: "en-US", PartOfSpeech: "adj/noun", Definition: "US spelling of 'grey'.", Variant: "UK: grey"},
	{Word: "theatre", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'theater'.", Variant: "US: theater"},
	{Word: "judgement", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK general spelling of 'judgment' (UK legal writing also uses 'judgment').", Variant: "US: judgment"},
	{Word: "defence", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'defense'.", Variant: "US: defense"},
	{Word: "travelling", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK doubled-L participle of 'travel'.", Variant: "US: traveling"},
	{Word: "storey", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a floor/level of a building (distinguished from 'story' = narrative).", Variant: "US: story"},
	{Word: "enquiry", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a general question or request for information.", Variant: "US: inquiry"},
	{Word: "prologue", Language: "en-GB", PartOfSpeech: "noun", Definition: "Standard UK/US spelling of an introductory chapter (US variant: prolog).", Variant: "US alt: prolog"},

	// --- Esperanto (Vortaro) ---
	{Word: "saluton", Language: "eo", PartOfSpeech: "interj", Definition: "Hello! Greetings! (accusative of 'saluto', elliptical for 'mi deziras al vi saluton')."},
	{Word: "libro", Language: "eo", PartOfSpeech: "noun", Definition: "Book (pl. libroj; acc. libron). Root libr-."},
	{Word: "libreto", Language: "eo", PartOfSpeech: "noun", Definition: "Booklet, chapbook, or libretto (libr- + diminutive suffix -et- + -o)."},
	{Word: "eldonejo", Language: "eo", PartOfSpeech: "noun", Definition: "Publishing house / publisher (eldon- 'publish' + -ej- 'place' + -o)."},
	{Word: "eldono", Language: "eo", PartOfSpeech: "noun", Definition: "Edition, publication, issue."},
	{Word: "verkisto", Language: "eo", PartOfSpeech: "noun", Definition: "Author, writer (verk- 'create/write a work' + -ist- 'professional' + -o)."},
	{Word: "leganto", Language: "eo", PartOfSpeech: "noun", Definition: "Reader (leg- 'read' + active present participle -ant- + -o)."},
	{Word: "vortaro", Language: "eo", PartOfSpeech: "noun", Definition: "Dictionary, lexicon (vort- 'word' + collective suffix -ar- + -o)."},
	{Word: "lingvo", Language: "eo", PartOfSpeech: "noun", Definition: "Language, tongue (pl. lingvoj)."},
	{Word: "espero", Language: "eo", PartOfSpeech: "noun", Definition: "Hope — root of 'Esperanto' ('one who hopes')."},
	{Word: "esperanto", Language: "eo", PartOfSpeech: "noun", Definition: "The international auxiliary language created by L. L. Zamenhof (1887); literally 'one who hopes'."},
	{Word: "ĉapitro", Language: "eo", PartOfSpeech: "noun", Definition: "Chapter of a book."},
	{Word: "paĝo", Language: "eo", PartOfSpeech: "noun", Definition: "Page of a book or document."},
	{Word: "tipografio", Language: "eo", PartOfSpeech: "noun", Definition: "Typography, typesetting craft."},
	{Word: "mondo", Language: "eo", PartOfSpeech: "noun", Definition: "World, globe."},
	{Word: "paco", Language: "eo", PartOfSpeech: "noun", Definition: "Peace."},
	{Word: "amiko", Language: "eo", PartOfSpeech: "noun", Definition: "Friend (mal-amiko = enemy)."},
	{Word: "domo", Language: "eo", PartOfSpeech: "noun", Definition: "House, home."},
	{Word: "tempo", Language: "eo", PartOfSpeech: "noun", Definition: "Time."},
	{Word: "tago", Language: "eo", PartOfSpeech: "noun", Definition: "Day ('bonan tagon' = good day)."},
	{Word: "nokto", Language: "eo", PartOfSpeech: "noun", Definition: "Night ('bonan nokton' = good night)."},
	{Word: "akvo", Language: "eo", PartOfSpeech: "noun", Definition: "Water."},
	{Word: "tero", Language: "eo", PartOfSpeech: "noun", Definition: "Earth, ground, land."},
	{Word: "ĉielo", Language: "eo", PartOfSpeech: "noun", Definition: "Sky, heaven."},
	{Word: "stelo", Language: "eo", PartOfSpeech: "noun", Definition: "Star ('la verda stelo' = the green star symbol of Esperanto)."},
	{Word: "verda", Language: "eo", PartOfSpeech: "adj", Definition: "Green."},
	{Word: "koro", Language: "eo", PartOfSpeech: "noun", Definition: "Heart — the muscular organ pumping blood through the body, or seat of affection (Esperanto; anatomio)."},
	{Word: "kapo", Language: "eo", PartOfSpeech: "noun", Definition: "Head — upper part of the human body housing the brain and sense organs (Esperanto)."},
	{Word: "cerbo", Language: "eo", PartOfSpeech: "noun", Definition: "Brain — central organ of the nervous system inside the skull (Esperanto)."},
	{Word: "okulo", Language: "eo", PartOfSpeech: "noun", Definition: "Eye — organ of sight (Esperanto; pl. okuloj)."},
	{Word: "orelo", Language: "eo", PartOfSpeech: "noun", Definition: "Ear — organ of hearing and balance (Esperanto)."},
	{Word: "nazo", Language: "eo", PartOfSpeech: "noun", Definition: "Nose — facial organ of smell and breathing (Esperanto)."},
	{Word: "buŝo", Language: "eo", PartOfSpeech: "noun", Definition: "Mouth — oral cavity for speech and eating (Esperanto)."},
	{Word: "lango", Language: "eo", PartOfSpeech: "noun", Definition: "Tongue — muscular organ in the mouth (Esperanto)."},
	{Word: "dento", Language: "eo", PartOfSpeech: "noun", Definition: "Tooth (Esperanto; pl. dentoj)."},
	{Word: "kolo", Language: "eo", PartOfSpeech: "noun", Definition: "Neck — part connecting the head to the torso (Esperanto)."},
	{Word: "ŝultro", Language: "eo", PartOfSpeech: "noun", Definition: "Shoulder (Esperanto)."},
	{Word: "brako", Language: "eo", PartOfSpeech: "noun", Definition: "Arm — upper limb from shoulder to wrist (Esperanto)."},
	{Word: "mano", Language: "eo", PartOfSpeech: "noun", Definition: "Hand (Esperanto; manplato = palm)."},
	{Word: "fingro", Language: "eo", PartOfSpeech: "noun", Definition: "Finger or toe (Esperanto; piedfingro = toe)."},
	{Word: "brusto", Language: "eo", PartOfSpeech: "noun", Definition: "Chest, thorax, breast (Esperanto)."},
	{Word: "pulmo", Language: "eo", PartOfSpeech: "noun", Definition: "Lung — respiratory organ in the chest (Esperanto)."},
	{Word: "stomako", Language: "eo", PartOfSpeech: "noun", Definition: "Stomach — digestive organ (Esperanto)."},
	{Word: "hepato", Language: "eo", PartOfSpeech: "noun", Definition: "Liver — vital metabolic organ in the abdomen (Esperanto)."},
	{Word: "reno", Language: "eo", PartOfSpeech: "noun", Definition: "Kidney — organ filtering blood and producing urine (Esperanto)."},
	{Word: "dorso", Language: "eo", PartOfSpeech: "noun", Definition: "Back of the body (Esperanto; dorsospino = spine)."},
	{Word: "spino", Language: "eo", PartOfSpeech: "noun", Definition: "Spine, vertebral column / backbone (Esperanto)."},
	{Word: "kruro", Language: "eo", PartOfSpeech: "noun", Definition: "Leg — lower limb (Esperanto)."},
	{Word: "genuo", Language: "eo", PartOfSpeech: "noun", Definition: "Knee — joint connecting thigh and shin (Esperanto)."},
	{Word: "piedo", Language: "eo", PartOfSpeech: "noun", Definition: "Foot (Esperanto; pl. piedoj)."},
	{Word: "sango", Language: "eo", PartOfSpeech: "noun", Definition: "Blood — fluid circulating through heart, arteries, and veins (Esperanto)."},
	{Word: "osto", Language: "eo", PartOfSpeech: "noun", Definition: "Bone — rigid skeletal tissue (Esperanto; skeleto = skeleton)."},
	{Word: "haŭto", Language: "eo", PartOfSpeech: "noun", Definition: "Skin — outer protective organ covering the body (Esperanto)."},
	{Word: "muskolo", Language: "eo", PartOfSpeech: "noun", Definition: "Muscle — contractile tissue producing movement (Esperanto)."},
	{Word: "nervo", Language: "eo", PartOfSpeech: "noun", Definition: "Nerve — fibre transmitting electrical impulses in the body (Esperanto)."},
	{Word: "arterio", Language: "eo", PartOfSpeech: "noun", Definition: "Artery — blood vessel carrying blood away from the heart (Esperanto)."},
	{Word: "vejno", Language: "eo", PartOfSpeech: "noun", Definition: "Vein — blood vessel returning blood to the heart (Esperanto)."},
	// Human Anatomy across FR / DE / ES / IT / PT / Koine Greek
	{Word: "cœur", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Heart — muscular organ pumping blood, or emotional core (French)."},
	{Word: "tête", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Head (French)."},
	{Word: "cerveau", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Brain (French)."},
	{Word: "œil", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Eye (French; pl. yeux)."},
	{Word: "main", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Hand (French)."},
	{Word: "sang", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Blood (French)."},
	{Word: "poumon", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Lung (French)."},
	{Word: "herz", Language: "de", PartOfSpeech: "noun (n)", Definition: "Heart (German)."},
	{Word: "kopf", Language: "de", PartOfSpeech: "noun (m)", Definition: "Head (German)."},
	{Word: "gehirn", Language: "de", PartOfSpeech: "noun (n)", Definition: "Brain (German)."},
	{Word: "auge", Language: "de", PartOfSpeech: "noun (n)", Definition: "Eye (German; pl. Augen)."},
	{Word: "hand", Language: "de", PartOfSpeech: "noun (f)", Definition: "Hand (German; pl. Hände)."},
	{Word: "blut", Language: "de", PartOfSpeech: "noun (n)", Definition: "Blood (German)."},
	{Word: "knochen", Language: "de", PartOfSpeech: "noun (m)", Definition: "Bone (German)."},
	{Word: "cabeza", Language: "es", PartOfSpeech: "noun (f)", Definition: "Head (Spanish)."},
	{Word: "cerebro", Language: "es", PartOfSpeech: "noun (m)", Definition: "Brain (Spanish)."},
	{Word: "ojo", Language: "es", PartOfSpeech: "noun (m)", Definition: "Eye (Spanish)."},
	{Word: "mano", Language: "es", PartOfSpeech: "noun (f)", Definition: "Hand (Spanish & Italian; feminine despite -o)."},
	{Word: "sangre", Language: "es", PartOfSpeech: "noun (f)", Definition: "Blood (Spanish)."},
	{Word: "pulmón", Language: "es", PartOfSpeech: "noun (m)", Definition: "Lung (Spanish)."},
	{Word: "testa", Language: "it", PartOfSpeech: "noun (f)", Definition: "Head (Italian)."},
	{Word: "cervello", Language: "it", PartOfSpeech: "noun (m)", Definition: "Brain (Italian)."},
	{Word: "occhio", Language: "it", PartOfSpeech: "noun (m)", Definition: "Eye (Italian; pl. occhi)."},
	{Word: "sangue", Language: "it", PartOfSpeech: "noun (m)", Definition: "Blood (Italian & Portuguese)."},
	{Word: "polmone", Language: "it", PartOfSpeech: "noun (m)", Definition: "Lung (Italian)."},
	{Word: "cabeça", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Head (Portuguese)."},
	{Word: "cérebro", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Brain (Portuguese)."},
	{Word: "olho", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Eye (Portuguese; pl. olhos)."},
	{Word: "mão", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Hand (Portuguese; pl. mãos)."},
	{Word: "pulmão", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Lung (Portuguese; pl. pulmões)."},
	{Word: "osso", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Bone (Portuguese & Italian)."},
	{Word: "pele", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Skin (Portuguese)."},
	{Word: "καρδία", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'kardia': heart, inner self, mind, seat of emotion and will (root of 'cardiac')."},
	{Word: "κεφαλή", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'kephale': head, source, authority."},
	{Word: "ὀφθαλμός", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Koine Greek 'ophthalmos': eye (root of 'ophthalmology')."},
	{Word: "χείρ", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'cheir': hand, power (root of 'chiropractor')."},
	{Word: "πούς", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Koine Greek 'pous': foot (root of 'podiatry')."},
	{Word: "αἷμα", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'haima': blood (root of 'haematology')."},
	{Word: "σῶμα", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'soma': body (root of 'somatic')."},
	{Word: "σάρξ", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'sarx': flesh, human nature."},
	{Word: "paroli", Language: "eo", PartOfSpeech: "verb", Definition: "To speak, talk (present: parolas, past: parolis, future: parolos)."},
	{Word: "skribi", Language: "eo", PartOfSpeech: "verb", Definition: "To write."},
	{Word: "legi", Language: "eo", PartOfSpeech: "verb", Definition: "To read."},
	{Word: "lerni", Language: "eo", PartOfSpeech: "verb", Definition: "To learn (lernejo = school)."},
	{Word: "ami", Language: "eo", PartOfSpeech: "verb", Definition: "To love (amo = love)."},
	{Word: "labori", Language: "eo", PartOfSpeech: "verb", Definition: "To work (laborejo = workplace)."},
	{Word: "esti", Language: "eo", PartOfSpeech: "verb", Definition: "To be (estas / estis / estos / estus / estu)."},
	{Word: "havi", Language: "eo", PartOfSpeech: "verb", Definition: "To have."},
	{Word: "dankon", Language: "eo", PartOfSpeech: "interj", Definition: "Thank you!"},
	{Word: "bonvolu", Language: "eo", PartOfSpeech: "verb", Definition: "Please (imperative of 'bonvoli', to be so kind)."},
	{Word: "ĉar", Language: "eo", PartOfSpeech: "conj", Definition: "Because, for."},
	{Word: "tamen", Language: "eo", PartOfSpeech: "conj", Definition: "However, nevertheless, yet."},

	// --- French ---
	{Word: "bonjour", Language: "fr", PartOfSpeech: "interj", Definition: "Hello, good day (French)."},
	{Word: "livre", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Book (French; fem. 'la livre' = pound)."},
	{Word: "chapitre", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Chapter (French)."},
	{Word: "éditeur", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Publisher or editor (French)."},
	{Word: "auteur", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Author (French; also 'autrice')."},
	{Word: "roman", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Novel (French)."},
	{Word: "oeuvre", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Complete body of work of an author, artist, or composer (œuvre)."},
	{Word: "milieu", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Social environment, setting, or middle."},
	{Word: "ennui", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Listlessness and dissatisfaction arising from boredom or lack of occupation."},
	{Word: "façade", Language: "fr", PartOfSpeech: "noun (f)", Definition: "The front face of a building, or an outward deceptive appearance."},
	{Word: "voilà", Language: "fr", PartOfSpeech: "interj", Definition: "There it is! Behold! (French)."},
	{Word: "merci", Language: "fr", PartOfSpeech: "interj", Definition: "Thank you (French)."},
	{Word: "bibliothèque", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Library or bookcase (French)."},

	// --- German ---
	{Word: "buch", Language: "de", PartOfSpeech: "noun (n)", Definition: "Book (German; pl. Bücher)."},
	{Word: "verlag", Language: "de", PartOfSpeech: "noun (m)", Definition: "Publishing house (German)."},
	{Word: "kapitel", Language: "de", PartOfSpeech: "noun (n)", Definition: "Chapter (German)."},
	{Word: "sprache", Language: "de", PartOfSpeech: "noun (f)", Definition: "Language, speech (German)."},
	{Word: "zeitgeist", Language: "de", PartOfSpeech: "noun (m)", Definition: "The defining spirit or intellectual mood of an historical era (Zeit + Geist)."},
	{Word: "weltanschauung", Language: "de", PartOfSpeech: "noun (f)", Definition: "A comprehensive worldview or philosophy of life (Welt + Anschauung)."},
	{Word: "bildungsroman", Language: "de", PartOfSpeech: "noun (m)", Definition: "A coming-of-age literary novel tracing a protagonist's moral and psychological growth."},
	{Word: "wanderlust", Language: "de", PartOfSpeech: "noun (f)", Definition: "A strong longing to travel and explore the world."},
	{Word: "schadenfreude", Language: "de", PartOfSpeech: "noun (f)", Definition: "Pleasure derived from another person's misfortune."},
	{Word: "gestalt", Language: "de", PartOfSpeech: "noun (f)", Definition: "An organised whole perceived as more than the sum of its parts."},
	{Word: "doppelgänger", Language: "de", PartOfSpeech: "noun (m)", Definition: "A spectral or uncanny double of a living person."},
	{Word: "leitmotif", Language: "de", PartOfSpeech: "noun (n)", Definition: "A recurrent thematic motif in music or literature (Leitmotiv)."},

	// --- Spanish (Castilian es-ES & Latin American es-419) ---
	{Word: "editorial", Language: "es", PartOfSpeech: "noun (f)", Definition: "Publishing house (Spanish 'la editorial')."},
	{Word: "capítulo", Language: "es", PartOfSpeech: "noun (m)", Definition: "Chapter (Spanish)."},
	{Word: "palabra", Language: "es", PartOfSpeech: "noun (f)", Definition: "Word (Spanish)."},
	{Word: "biblioteca", Language: "es", PartOfSpeech: "noun (f)", Definition: "Library (Spanish & Italian)."},
	{Word: "librería", Language: "es", PartOfSpeech: "noun (f)", Definition: "Bookshop / bookstore (Spanish; false friend of English 'library')."},
	{Word: "imprenta", Language: "es", PartOfSpeech: "noun (f)", Definition: "Printing press / print shop (Spanish)."},
	{Word: "novela", Language: "es", PartOfSpeech: "noun (f)", Definition: "Novel (Spanish)."},
	{Word: "prólogo", Language: "es", PartOfSpeech: "noun (m)", Definition: "Prologue / foreword (Spanish & Portuguese)."},
	{Word: "epílogo", Language: "es", PartOfSpeech: "noun (m)", Definition: "Epilogue (Spanish & Portuguese)."},
	{Word: "tipografía", Language: "es", PartOfSpeech: "noun (f)", Definition: "Typography (Spanish)."},
	{Word: "corazón", Language: "es", PartOfSpeech: "noun (m)", Definition: "Heart (Spanish)."},
	{Word: "mañana", Language: "es", PartOfSpeech: "noun/adv", Definition: "Morning or tomorrow (Spanish)."},
	{Word: "gracias", Language: "es", PartOfSpeech: "interj", Definition: "Thank you (Spanish)."},
	{Word: "aficionado", Language: "es", PartOfSpeech: "noun (m)", Definition: "An ardent devotee, enthusiast, or connoisseur."},
	{Word: "ordenador", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Computer (Castilian / European Spanish; LatAm: computadora).", Variant: "es-419: computadora"},
	{Word: "computadora", Language: "es-419", PartOfSpeech: "noun (f)", Definition: "Computer (Latin American Spanish; Spain: ordenador).", Variant: "es-ES: ordenador"},
	{Word: "coche", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Car, automobile (Castilian Spanish; LatAm: carro / auto).", Variant: "es-419: carro / auto"},
	{Word: "carro", Language: "es-419", PartOfSpeech: "noun (m)", Definition: "Car, automobile (Mexico, Colombia, Central America; Spain: coche; Southern Cone: auto).", Variant: "es-ES: coche"},
	{Word: "móvil", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Mobile phone (Castilian Spanish; LatAm: celular).", Variant: "es-419: celular"},
	{Word: "celular", Language: "es-419", PartOfSpeech: "noun (m)", Definition: "Mobile phone (Latin American Spanish; Spain: móvil).", Variant: "es-ES: móvil"},
	{Word: "zumo", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Fruit juice (Castilian Spanish; LatAm: jugo).", Variant: "es-419: jugo"},
	{Word: "jugo", Language: "es-419", PartOfSpeech: "noun (m)", Definition: "Fruit juice (Latin American Spanish; Spain: zumo).", Variant: "es-ES: zumo"},
	{Word: "piso", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Flat / apartment (Castilian Spanish; LatAm: apartamento / departamento).", Variant: "es-419: apartamento / departamento"},
	{Word: "apartamento", Language: "es-419", PartOfSpeech: "noun (m)", Definition: "Apartment / flat (Latin American Spanish; Spain: piso).", Variant: "es-ES: piso"},
	{Word: "bolígrafo", Language: "es-ES", PartOfSpeech: "noun (m)", Definition: "Ballpoint pen (Castilian Spanish; LatAm: pluma / lapicera / esfero).", Variant: "es-419: pluma / lapicera"},
	{Word: "vosotros", Language: "es-ES", PartOfSpeech: "pronoun", Definition: "Informal plural 'you' used in Peninsular/Castilian Spain (Latin America uses 'ustedes' for both formal and informal plural).", Variant: "es-419: ustedes"},
	{Word: "ustedes", Language: "es-419", PartOfSpeech: "pronoun", Definition: "Plural 'you' (both formal and informal across Latin America & Canary Islands; formal only in Peninsular Spain).", Variant: "es-ES informal: vosotros"},
	{Word: "derechos de autor", Language: "es", PartOfSpeech: "noun (m pl)", Definition: "Copyright / author's rights (Spanish; Spain life+70 [life+80 pre-1987], Mexico life+100)."},

	// --- Italian ---
	{Word: "editore", Language: "it", PartOfSpeech: "noun (m)", Definition: "Publisher (Italian)."},
	{Word: "capitolo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Chapter (Italian)."},
	{Word: "romanzo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Novel (Italian)."},
	{Word: "cuore", Language: "it", PartOfSpeech: "noun (m)", Definition: "Heart (Italian, from Latin cor)."},
	{Word: "giorno", Language: "it", PartOfSpeech: "noun (m)", Definition: "Day (Italian; 'buongiorno' = good day)."},
	{Word: "strada", Language: "it", PartOfSpeech: "noun (f)", Definition: "Road, street (Italian; 'cartello stradale' = road sign)."},
	{Word: "silenzio", Language: "it", PartOfSpeech: "noun (m)", Definition: "Silence, stillness (Italian)."},
	{Word: "ricerca", Language: "it", PartOfSpeech: "noun (f)", Definition: "Search, quest, research (Italian)."},
	// Virginia Moriconi Italian quote vocabulary ("Un giorno passai vicino ad un cartello stradale...")
	{Word: "un", Language: "it", PartOfSpeech: "art (m)", Definition: "A, an (Italian masculine indefinite article; 'un giorno' = one day)."},
	{Word: "passai", Language: "it", PartOfSpeech: "verb", Definition: "I passed, I went by (Italian: 1st sg. passato remoto of 'passare')."},
	{Word: "passare", Language: "it", PartOfSpeech: "verb", Definition: "To pass, go by, spend time (Italian; passato remoto: passai, passò)."},
	{Word: "vicino", Language: "it", PartOfSpeech: "adv/adj", Definition: "Near, close by, neighbouring (Italian; 'vicino a/ad' = near to)."},
	{Word: "ad", Language: "it", PartOfSpeech: "prep", Definition: "To, at, near (Italian euphonic form of 'a' before a vowel, e.g. 'ad un')."},
	{Word: "cartello", Language: "it", PartOfSpeech: "noun (m)", Definition: "Sign, signboard, notice, placard (Italian; 'cartello stradale' = road sign)."},
	{Word: "stradale", Language: "it", PartOfSpeech: "adj", Definition: "Road-, street-, highway- (Italian, from 'strada'; 'cartello stradale' = road sign)."},
	{Word: "cartello stradale", Language: "it", PartOfSpeech: "noun (m)", Definition: "Road sign, street sign (Italian)."},
	{Word: "subito", Language: "it", PartOfSpeech: "adv", Definition: "Suddenly, immediately, right away, at once (Italian)."},
	{Word: "la", Language: "it", PartOfSpeech: "art (f)", Definition: "The (Italian feminine singular definite article; 'la strada' = the road)."},
	{Word: "finì", Language: "it", PartOfSpeech: "verb", Definition: "Ended, finished, came to an end (Italian: 3rd sg. passato remoto of 'finire')."},
	{Word: "finire", Language: "it", PartOfSpeech: "verb", Definition: "To finish, end, come to an end (Italian; passato remoto: finì; past part.: finito/finita)."},
	{Word: "mi", Language: "it", PartOfSpeech: "pron", Definition: "Myself, to me, me (Italian reflexive/object pronoun; 'mi ritrovai' = I found myself)."},
	{Word: "ritrovai", Language: "it", PartOfSpeech: "verb", Definition: "I found myself, I found again (Italian: 1st sg. passato remoto of 'ritrovarsi' / 'ritrovare')."},
	{Word: "ritrovare", Language: "it", PartOfSpeech: "verb", Definition: "To find again, rediscover; reflexive 'ritrovarsi' = to find oneself (Italian)."},
	{Word: "ritrovarsi", Language: "it", PartOfSpeech: "verb (refl)", Definition: "To find oneself (in a place or state), to meet up (Italian; 'mi ritrovai' = I found myself)."},
	{Word: "in", Language: "it", PartOfSpeech: "prep", Definition: "In, into, within (Italian; 'in un silenzio' = in a silence)."},
	{Word: "fuori", Language: "it", PartOfSpeech: "adv/prep", Definition: "Outside, out of, beyond (Italian; 'fuori dal tempo' = outside of time, timeless)."},
	{Word: "fuori dal tempo", Language: "it", PartOfSpeech: "phrase", Definition: "Outside of time, timeless, untouched by time (Italian)."},
	{Word: "dal", Language: "it", PartOfSpeech: "prep (art)", Definition: "From the, out of the, by the (Italian articulated preposition: da + il)."},
	{Word: "tempo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Time; weather; musical tempo (Italian; 'fuori dal tempo' = timeless)."},
	{Word: "fiorito", Language: "it", PartOfSpeech: "adj/part", Definition: "Flowering, blossoming, blooming, flowery (Italian past part. of 'fiorire')."},
	{Word: "fiorire", Language: "it", PartOfSpeech: "verb", Definition: "To flower, bloom, blossom, flourish (Italian; past part.: fiorito)."},
	{Word: "pastorale", Language: "it", PartOfSpeech: "adj", Definition: "Pastoral, bucolic, serene and rural (Italian)."},
	{Word: "il", Language: "it", PartOfSpeech: "art (m)", Definition: "The (Italian masculine singular definite article; 'il mio cuore' = my heart)."},
	{Word: "mio", Language: "it", PartOfSpeech: "adj (poss)", Definition: "My, mine (Italian masculine singular possessive; 'il mio cuore' = my heart)."},
	{Word: "sussultò", Language: "it", PartOfSpeech: "verb", Definition: "Leapt, jumped, gave a start, thrilled (Italian: 3rd sg. passato remoto of 'sussultare')."},
	{Word: "sussultare", Language: "it", PartOfSpeech: "verb", Definition: "To startle, leap, jump or jolt with emotion (Italian; passato remoto: sussultò)."},
	{Word: "finalmente", Language: "it", PartOfSpeech: "adv", Definition: "Finally, at last (Italian)."},
	{Word: "era", Language: "it", PartOfSpeech: "verb", Definition: "Was, used to be (Italian: 3rd sg. imperfetto of 'essere'; 'era finita' = was over)."},
	{Word: "essere", Language: "it", PartOfSpeech: "verb", Definition: "To be (Italian; imperfetto: era)."},
	{Word: "finita", Language: "it", PartOfSpeech: "adj/part (f)", Definition: "Finished, ended, over (Italian feminine past part. of 'finire'; 'la ricerca era finita')."},
	{Word: "finito", Language: "it", PartOfSpeech: "adj/part (m)", Definition: "Finished, ended, completed, over (Italian masculine past part. of 'finire')."},
	{Word: "verde", Language: "it", PartOfSpeech: "adj", Definition: "Green (Italian, Spanish & Portuguese)."},
	{Word: "rimedio", Language: "it", PartOfSpeech: "noun (m)", Definition: "Remedy, cure (Italian; 'Verde Rimedio' = Green Remedy)."},
	{Word: "notte", Language: "it", PartOfSpeech: "noun (f)", Definition: "Night (Italian; 'Notte-Luna' = Night-Moon)."},
	{Word: "disertore", Language: "it", PartOfSpeech: "noun (m)", Definition: "Deserter (Italian; 'Il Disertore' by Giuseppe Dessì)."},
	{Word: "mamma", Language: "it", PartOfSpeech: "noun (f)", Definition: "Mother, mum (Italian)."},

	// --- Portuguese (pt / pt-PT / pt-BR) ---
	{Word: "livro", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Book (Portuguese; pl. livros; dim. livrinho)."},
	{Word: "capítulo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Chapter of a book (Portuguese; pl. capítulos)."},
	{Word: "editora", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Publishing house / publisher (Portuguese)."},
	{Word: "editor", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Editor or publisher (Portuguese; fem. editora)."},
	{Word: "edição", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Edition, issue, or editing process (Portuguese; pl. edições)."},
	{Word: "autor", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Author, writer (Portuguese; fem. autora)."},
	{Word: "escritor", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Writer, literary author (Portuguese; fem. escritora)."},
	{Word: "leitor", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Reader (Portuguese; fem. leitora; pl. leitores)."},
	{Word: "leitura", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Reading, perusal (Portuguese)."},
	{Word: "romance", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Novel (Portuguese; false friend of English 'romance' — a romantic love story is 'romance romântico')."},
	{Word: "conto", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Short story or tale (Portuguese; pl. contos)."},
	{Word: "novela", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Novella; in Brazil also a television soap opera (telenovela)."},
	{Word: "crónica", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Literary chronicle, essay, or newspaper column (European Portuguese; BR: crônica).", Variant: "pt-BR: crônica"},
	{Word: "crônica", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Literary chronicle, essay, or newspaper column (Brazilian Portuguese; PT: crónica).", Variant: "pt-PT: crónica"},
	{Word: "poesia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Poetry (Portuguese & Italian)."},
	{Word: "poema", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Poem (Portuguese; pl. poemas)."},
	{Word: "verso", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Line of poetry, verse, or reverse side of a leaf (Portuguese)."},
	{Word: "prosa", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Prose (Portuguese)."},
	{Word: "ensaio", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Essay, treatise, or rehearsal (Portuguese)."},
	{Word: "biografia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Biography (Portuguese)."},
	{Word: "prefácio", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Preface, foreword (Portuguese)."},
	{Word: "prólogo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Prologue (Portuguese)."},
	{Word: "epílogo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Epilogue (Portuguese)."},
	{Word: "índice", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Table of contents or index (Portuguese)."},
	{Word: "sumário", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Table of contents / summary (especially Brazilian book design)."},
	{Word: "folha de rosto", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Title page of a printed or digital book (Portuguese)."},
	{Word: "capa", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Book cover, jacket, or cloak (Portuguese; 'capa dura' = hardback, 'brochura' = paperback)."},
	{Word: "lombada", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Spine of a book (Portuguese)."},
	{Word: "colofão", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Colophon — printer's and typographer's note at the end of a book (Portuguese)."},
	{Word: "manuscrito", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Manuscript (Portuguese)."},
	{Word: "revisão", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Proofreading, copy-editing, or revision (Portuguese)."},
	{Word: "tradução", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Translation (Portuguese; tradutor/tradutora = translator)."},
	{Word: "tipografia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Typography or letterpress print shop (Portuguese & Italian)."},
	{Word: "imprensa", Language: "pt", PartOfSpeech: "noun (f)", Definition: "The press, printing press, or journalism (Portuguese)."},
	{Word: "biblioteca", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Library (Portuguese)."},
	{Word: "livraria", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Bookshop / bookstore (Portuguese; false friend of English 'library')."},
	{Word: "página", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Page of a book or document (Portuguese)."},
	{Word: "parágrafo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Paragraph (Portuguese)."},
	{Word: "frase", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Sentence or phrase (Portuguese)."},
	{Word: "palavra", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Word (Portuguese; pl. palavras)."},
	{Word: "dicionário", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Dictionary (Portuguese)."},
	{Word: "gramática", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Grammar (Portuguese)."},
	{Word: "ortografia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Orthography / spelling (e.g. Acordo Ortográfico de 1990)."},
	{Word: "língua", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Language or tongue (Portuguese)."},
	{Word: "idioma", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Language (Portuguese; masculine despite ending in -a)."},
	{Word: "português", Language: "pt", PartOfSpeech: "noun/adj", Definition: "Portuguese language or people (Portugal, Brazil, PALOP, Timor-Leste, Macau)."},
	{Word: "lusofonia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "The Portuguese-speaking world and cultural community (CPLP nations)."},
	{Word: "saudade", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Deep, bittersweet nostalgic longing for an absent person, place, or time (Portuguese)."},
	{Word: "desenrascanço", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Artful improvisation or resourcefulness under pressure (European Portuguese)."},
	{Word: "cafuné", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Tenderly running one's fingers through a loved one's hair (Brazilian Portuguese, of Kimbundu origin)."},
	{Word: "fado", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Traditional melancholic Lisbon/Coimbra song genre; also fate or destiny (from Latin fatum)."},
	{Word: "coração", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Heart (Portuguese, from Latin cor; pl. corações)."},
	{Word: "alma", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Soul, spirit (Portuguese & Spanish)."},
	{Word: "esperança", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Hope (Portuguese)."},
	{Word: "amor", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Love (Portuguese & Spanish)."},
	{Word: "paz", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Peace (Portuguese & Spanish)."},
	{Word: "verdade", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Truth (Portuguese)."},
	{Word: "liberdade", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Liberty, freedom (Portuguese)."},
	{Word: "história", Language: "pt", PartOfSpeech: "noun (f)", Definition: "History or story (Portuguese)."},
	{Word: "memória", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Memory or memoir (Portuguese)."},
	{Word: "tempo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Time or weather (Portuguese & Italian)."},
	{Word: "mundo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "World (Portuguese & Spanish)."},
	{Word: "vida", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Life (Portuguese & Spanish)."},
	{Word: "morte", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Death (Portuguese & Italian)."},
	{Word: "casa", Language: "pt", PartOfSpeech: "noun (f)", Definition: "House, home (Portuguese, Spanish & Italian)."},
	{Word: "cidade", Language: "pt", PartOfSpeech: "noun (f)", Definition: "City, town (Portuguese)."},
	{Word: "aldeia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Village (Portuguese, from Arabic al-ḍayʿa)."},
	{Word: "estrada", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Road, highway (Portuguese)."},
	{Word: "mar", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Sea (Portuguese & Spanish)."},
	{Word: "céu", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Sky, heaven (Portuguese; pl. céus)."},
	{Word: "terra", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Earth, land, soil, homeland (Portuguese & Italian)."},
	{Word: "água", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Water (Portuguese)."},
	{Word: "fogo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Fire (Portuguese)."},
	{Word: "luz", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Light (Portuguese & Spanish)."},
	{Word: "sombra", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Shadow, shade (Portuguese & Spanish)."},
	{Word: "dia", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Day (Portuguese; 'bom dia' = good morning)."},
	{Word: "noite", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Night (Portuguese; 'boa noite' = good evening / good night)."},
	{Word: "amanhã", Language: "pt", PartOfSpeech: "adv/noun", Definition: "Tomorrow (Portuguese)."},
	{Word: "ontem", Language: "pt", PartOfSpeech: "adv", Definition: "Yesterday (Portuguese)."},
	{Word: "hoje", Language: "pt", PartOfSpeech: "adv", Definition: "Today (Portuguese)."},
	{Word: "sempre", Language: "pt", PartOfSpeech: "adv", Definition: "Always (Portuguese & Italian)."},
	{Word: "nunca", Language: "pt", PartOfSpeech: "adv", Definition: "Never (Portuguese & Spanish)."},
	{Word: "obrigado", Language: "pt", PartOfSpeech: "interj", Definition: "Thank you (Portuguese, spoken by male; fem. obrigada)."},
	{Word: "obrigada", Language: "pt", PartOfSpeech: "interj", Definition: "Thank you (Portuguese, spoken by female; masc. obrigado)."},
	{Word: "olá", Language: "pt", PartOfSpeech: "interj", Definition: "Hello, hi (Portuguese)."},
	{Word: "adeus", Language: "pt", PartOfSpeech: "interj", Definition: "Goodbye, farewell (Portuguese, literally 'to God')."},
	{Word: "por favor", Language: "pt", PartOfSpeech: "phrase", Definition: "Please (Portuguese & Spanish)."},
	{Word: "amigo", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Friend (Portuguese & Spanish; fem. amiga)."},
	{Word: "família", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Family (Portuguese)."},
	{Word: "trabalho", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Work, labour, literary work (Portuguese)."},
	{Word: "conhecimento", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Knowledge, acquaintance (Portuguese)."},
	{Word: "sabedoria", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Wisdom (Portuguese)."},
	{Word: "silêncio", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Silence, quietness (Portuguese)."},
	{Word: "escritura", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Scripture, writing, or legal deed (Portuguese)."},
	{Word: "bíblia", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Bible (Portuguese; e.g. João Ferreira de Almeida translation)."},
	{Word: "ler", Language: "pt", PartOfSpeech: "verb", Definition: "To read (Portuguese; leio, lê, lido)."},
	{Word: "escrever", Language: "pt", PartOfSpeech: "verb", Definition: "To write (Portuguese; escrito = written)."},
	{Word: "publicar", Language: "pt", PartOfSpeech: "verb", Definition: "To publish (Portuguese; publicação = publication)."},
	{Word: "traduzir", Language: "pt", PartOfSpeech: "verb", Definition: "To translate (Portuguese)."},
	{Word: "falar", Language: "pt", PartOfSpeech: "verb", Definition: "To speak, talk (Portuguese)."},
	{Word: "saber", Language: "pt", PartOfSpeech: "verb", Definition: "To know (facts/how to) (Portuguese & Spanish)."},
	{Word: "querer", Language: "pt", PartOfSpeech: "verb", Definition: "To want, wish, love (Portuguese & Spanish)."},
	{Word: "ser", Language: "pt", PartOfSpeech: "verb", Definition: "To be (permanent essence/identity) (Portuguese & Spanish)."},
	{Word: "estar", Language: "pt", PartOfSpeech: "verb", Definition: "To be (temporary state/location) (Portuguese & Spanish)."},
	{Word: "autocarro", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Bus / coach (European Portuguese; BR: ônibus).", Variant: "pt-BR: ônibus"},
	{Word: "ônibus", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Bus (Brazilian Portuguese; PT: autocarro).", Variant: "pt-PT: autocarro"},
	{Word: "comboio", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Train (European Portuguese; BR: trem).", Variant: "pt-BR: trem"},
	{Word: "trem", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Train (Brazilian Portuguese; PT: comboio).", Variant: "pt-PT: comboio"},
	{Word: "telemóvel", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Mobile phone (European Portuguese; BR: celular).", Variant: "pt-BR: celular"},
	{Word: "celular", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Mobile phone (Brazilian Portuguese; PT: telemóvel).", Variant: "pt-PT: telemóvel"},
	{Word: "ecrã", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Screen, display (European Portuguese; BR: tela).", Variant: "pt-BR: tela"},
	{Word: "facto", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Fact, or man's suit (European Portuguese; BR 'fact': fato).", Variant: "pt-BR: fato"},
	{Word: "fato", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Fact (Brazilian Portuguese); man's suit (European Portuguese).", Variant: "pt-PT (fact): facto"},
	{Word: "equipa", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Team (European Portuguese; BR: equipe).", Variant: "pt-BR: equipe"},
	{Word: "equipe", Language: "pt", PartOfSpeech: "noun (f)", Definition: "Team (Brazilian Portuguese; PT: equipa).", Variant: "pt-PT: equipa"},
	{Word: "pequeno-almoço", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Breakfast (European Portuguese; BR: café da manhã).", Variant: "pt-BR: café da manhã"},
	{Word: "direitos autorais", Language: "pt", PartOfSpeech: "noun (m pl)", Definition: "Copyright / author's rights (BR; PT: direitos de autor).", Variant: "pt-PT: direitos de autor"},
	{Word: "domínio público", Language: "pt", PartOfSpeech: "noun (m)", Definition: "Public domain (life of author + 70 years in Portugal & Brazil)."},
	{Word: "tipografia", Language: "it", PartOfSpeech: "noun (f)", Definition: "Typography or printing house (Italian)."},
	{Word: "chiaroscuro", Language: "it", PartOfSpeech: "noun (m)", Definition: "Strong dramatic contrast between light and shadow in art or prose."},
	{Word: "incunabula", Language: "it", PartOfSpeech: "noun (pl)", Definition: "Books printed in Europe before 1501, during the cradle era of movable type."},
	{Word: "quarto", Language: "it", PartOfSpeech: "noun (m)", Definition: "Book format where each full sheet is folded twice to form four leaves (eight pages)."},
	{Word: "octavo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Book format where each sheet is folded three times into eight leaves (sixteen pages)."},
	{Word: "crescendo", Language: "it", PartOfSpeech: "noun (m)", Definition: "A gradual increase in loudness or narrative intensity."},
	{Word: "grazie", Language: "it", PartOfSpeech: "interj", Definition: "Thank you (Italian)."},

	// --- Greek (Koine / Polytonic & Monotonic) ---
	{Word: "λόγος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Koine/Classical Greek 'logos': word, reason, account, discourse, or Divine Word."},
	{Word: "logos", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Transliteration of λόγος — word, reason, principle, or discourse."},
	{Word: "ἀγάπη", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'agape': selfless, unconditional, sacrificial love."},
	{Word: "agape", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Transliteration of ἀγάπη — selfless, unconditional love."},
	{Word: "βίβλος", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine/Classical Greek 'biblos': papyrus roll, book, scripture (origin of 'Bible')."},
	{Word: "βιβλίον", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'biblion': little book, scroll, document."},
	{Word: "γραφή", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'graphe': writing, scripture, inscription."},
	{Word: "εὐαγγέλιον", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'euangelion': good news, gospel."},
	{Word: "σοφία", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Greek 'sophia': wisdom, philosophical insight."},
	{Word: "πνεῦμα", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'pneuma': breath, wind, spirit."},
	{Word: "ψυχή", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Greek 'psyche': soul, life, mind."},
	{Word: "κόσμος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'kosmos': ordered universe, world, adornment."},
	{Word: "χρόνος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'chronos': sequential, measurable clock time."},
	{Word: "καιρός", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'kairos': the opportune, decisive, or appointed moment in time."},
	{Word: "ἀλήθεια", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'aletheia': truth, unconcealed reality."},
	{Word: "χάρις", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'charis': grace, favour, gratitude, beauty."},
	// --- Modern Monotonic Greek (el — single acute accent / tonos, official since 1982) ---
	{Word: "βιβλίο", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'vivlío': book (pl. βιβλία)."},
	{Word: "λέξη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'léxi': word (pl. λέξεις)."},
	{Word: "καλημέρα", Language: "el", PartOfSpeech: "interj", Definition: "Monotonic Greek 'kaliméra': good morning!"},
	{Word: "καλησπέρα", Language: "el", PartOfSpeech: "interj", Definition: "Monotonic Greek 'kalispéra': good evening!"},
	{Word: "καληνύχτα", Language: "el", PartOfSpeech: "interj", Definition: "Monotonic Greek 'kalinýchta': good night!"},
	{Word: "ευχαριστώ", Language: "el", PartOfSpeech: "verb", Definition: "Monotonic Greek 'efcharistó': thank you."},
	{Word: "παρακαλώ", Language: "el", PartOfSpeech: "verb", Definition: "Monotonic Greek 'parakaló': please / you're welcome."},
	{Word: "συγγνώμη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'syngnómi': sorry, excuse me, pardon."},
	{Word: "Ελλάδα", Language: "el", PartOfSpeech: "proper noun (f)", Definition: "Monotonic Greek 'Elláda': Greece."},
	{Word: "Αθήνα", Language: "el", PartOfSpeech: "proper noun (f)", Definition: "Monotonic Greek 'Athína': Athens (capital of Greece) or Athena (goddess of wisdom)."},
	{Word: "ελληνικά", Language: "el", PartOfSpeech: "noun (n pl)", Definition: "Monotonic Greek 'elliniká': the Greek language."},
	{Word: "γλώσσα", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'glóssa': language, tongue."},
	{Word: "λεξικό", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'lexikó': dictionary, lexicon."},
	{Word: "βιβλιοθήκη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'vivliothíki': library, bookcase."},
	{Word: "έκδοση", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'ékdosi': edition, publication, release."},
	{Word: "συγγραφέας", Language: "el", PartOfSpeech: "noun (m/f)", Definition: "Monotonic Greek 'syngraféas': author, writer."},
	{Word: "εκδότης", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'ekdótis': publisher, editor."},
	{Word: "ποίηση", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'píisi': poetry."},
	{Word: "μυθιστόρημα", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'mythistórima': novel."},
	{Word: "διήγημα", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'diígima': short story, tale."},
	{Word: "κείμενο", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'kímeno': text, passage."},
	{Word: "σελίδα", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'selída': page."},
	{Word: "κεφάλαιο", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'kefálaio': chapter (or capital)."},
	{Word: "τυπογραφία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'typografía': typography, printing."},
	{Word: "μετάφραση", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'metáfrasi': translation."},
	{Word: "ιστορία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'istoría': history, story."},
	{Word: "φιλοσοφία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'filosofía': philosophy."},
	{Word: "επιστήμη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'epistími': science, knowledge."},
	{Word: "αστρονομία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'astronomía': astronomy."},
	{Word: "αστερισμός", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'asterismós': constellation (pl. αστερισμοί)."},
	{Word: "αστέρι", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'astéri': star (pl. αστέρια)."},
	{Word: "ουρανός", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'ouranós': sky, heaven."},
	{Word: "γαλαξίας", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'galaxías': galaxy, the Milky Way."},
	{Word: "ήλιος", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'ílios': sun."},
	{Word: "σελήνη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'selíni': moon (formal/astronomical; everyday: φεγγάρι)."},
	{Word: "φεγγάρι", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'fengári': moon."},
	{Word: "Κασσιόπεια", Language: "el", PartOfSpeech: "proper noun (f)", Definition: "Monotonic Greek 'Kassiópeia': Cassiopeia — northern W-shaped constellation named after the boastful queen of Aethiopia, wife of Cepheus and mother of Andromeda."},
	{Word: "Κηφεύς", Language: "el", PartOfSpeech: "proper noun (m)", Definition: "Greek 'Kiféfs' / 'Kepheús' (modern: Κηφέας): Cepheus — northern circumpolar constellation named after the mythical King of Aethiopia, husband of Cassiopeia."},
	{Word: "Προμηθεύς", Language: "el", PartOfSpeech: "proper noun (m)", Definition: "Greek 'Promithéfs' / 'Prometheús' (modern: Προμηθέας): Prometheus — Titan of forethought who stole fire for humanity."},
	{Word: "Ανδρομέδα", Language: "el", PartOfSpeech: "proper noun (f)", Definition: "Monotonic Greek 'Androméda': Andromeda — northern constellation and neighbouring spiral galaxy, named after the daughter of Cepheus and Cassiopeia."},
	{Word: "Περσεύς", Language: "el", PartOfSpeech: "proper noun (m)", Definition: "Greek 'Perséfs' (modern: Περσέας): Perseus — northern constellation and mythical hero who rescued Andromeda."},
	{Word: "Ωρίων", Language: "el", PartOfSpeech: "proper noun (m)", Definition: "Greek 'Oríon' (modern: Ωρίωνας): Orion — prominent equatorial constellation of the Hunter."},
	{Word: "Ηρακλής", Language: "el", PartOfSpeech: "proper noun (m)", Definition: "Monotonic Greek 'Iraklís': Hercules / Heracles — northern constellation and Greek hero."},
	{Word: "μύθος", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'mýthos': myth, legend, fable."},
	{Word: "τραγωδία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'tragodía': tragedy."},
	{Word: "κωμωδία", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'komodía': comedy."},
	{Word: "θέατρο", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'théatro': theatre."},
	{Word: "μουσική", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'mousikí': music."},
	{Word: "τέχνη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'téchni': art, craft."},
	{Word: "άνθρωπος", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'ánthropos': human being, person."},
	{Word: "αγάπη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'agápi': love, affection."},
	{Word: "ζωή", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'zoí': life."},
	{Word: "θάνατος", Language: "el", PartOfSpeech: "noun (m)", Definition: "Monotonic Greek 'thánatos': death."},
	{Word: "θάλασσα", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'thálassa': sea."},
	{Word: "νερό", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'neró': water."},
	{Word: "φως", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'fos': light."},
	{Word: "καρδιά", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'kardiá': heart."},
	{Word: "ψυχή", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'psychí': soul, spirit."},
	{Word: "σπίτι", Language: "el", PartOfSpeech: "noun (n)", Definition: "Monotonic Greek 'spíti': house, home."},
	{Word: "πόλη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'póli': city, town."},
	{Word: "ημέρα", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'iméra': day (colloquial: μέρα)."},
	{Word: "νύχτα", Language: "el", PartOfSpeech: "noun (f)", Definition: "Monotonic Greek 'nýchta': night."},

	// --- Latin (ISO 639-1: la | ISO 639-2/3: lat — Classical, Ecclesiastical, Legal & Literary Latin) ---
	{Word: "et", Language: "la", PartOfSpeech: "conj", Definition: "Latin (la/lat): and, also, even (ligature '&' originates from 'et', as in '&c.' = 'et cetera')."},
	{Word: "cetera", Language: "la", PartOfSpeech: "adj (n pl)", Definition: "Latin (la/lat): the rest, the remaining things ('et cetera' / archaic '&c.')."},
	{Word: "liber", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): book, scroll, inner bark of a tree (also adj. 'free')."},
	{Word: "verbum", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): word, speech, verb (pl. verba)."},
	{Word: "veritas", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): truth, reality, veracity."},
	{Word: "lux", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): light, daylight ('fiat lux' = let there be light)."},
	{Word: "pax", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): peace, treaty, harmony."},
	{Word: "amor", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): love, affection, devotion."},
	{Word: "vita", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): life, way of life."},
	{Word: "mors", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): death ('memento mori' = remember that you must die)."},
	{Word: "tempus", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): time, season ('tempus fugit' = time flies)."},
	{Word: "deus", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): God, deity (gen. Dei; voc. Deus)."},
	{Word: "dominus", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): Lord, master, owner ('Anno Domini' = in the year of the Lord)."},
	{Word: "spiritus", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): breath, wind, spirit, soul."},
	{Word: "sanctus", Language: "la", PartOfSpeech: "adj", Definition: "Latin (la/lat): holy, sacred, consecrated."},
	{Word: "pater", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): father, senator ('Pater Noster' = Our Father)."},
	{Word: "mater", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): mother ('alma mater' = nourishing mother)."},
	{Word: "filius", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): son ('Terræ Filius' = son of the earth / Oxford satirical orator)."},
	{Word: "terra", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): earth, land, ground (gen. terrae / terræ)."},
	{Word: "terræ", Language: "la", PartOfSpeech: "noun (f gen)", Definition: "Latin (la/lat): of the earth (genitive singular of 'terra', ligature form of 'terrae'; e.g. 'Terræ Filius')."},
	{Word: "terrae", Language: "la", PartOfSpeech: "noun (f gen)", Definition: "Latin (la/lat): of the earth (genitive singular of 'terra')."},
	{Word: "caelum", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): sky, heaven, firmament (also the constellation Caelum, the Chisel)."},
	{Word: "stella", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): star (pl. stellae)."},
	{Word: "mare", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): sea, ocean (pl. maria)."},
	{Word: "aqua", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): water."},
	{Word: "ignis", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): fire, flame."},
	{Word: "rex", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): king, ruler (gen. regis)."},
	{Word: "lex", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): law, statute, rule (gen. legis)."},
	{Word: "urbs", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): city, especially Rome."},
	{Word: "homo", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): human being, person (pl. homines)."},
	{Word: "corpus", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): body, collected body of writings (pl. corpora)."},
	{Word: "anima", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): breath, life-force, soul."},
	{Word: "mens", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): mind, intellect, reason ('mens sana in corpore sano')."},
	{Word: "cor", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): heart (gen. cordis)."},
	{Word: "ars", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): art, skill, craft ('ars longa, vita brevis')."},
	{Word: "scientia", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): knowledge, science, expertise."},
	{Word: "sapientia", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): wisdom, discernment."},
	{Word: "gloria", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): glory, fame, renown."},
	{Word: "fides", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): faith, trust, loyalty ('bona fide' = in good faith)."},
	{Word: "spes", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): hope, expectation."},
	{Word: "caritas", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): charity, Christian love, esteem."},
	{Word: "dramatis", Language: "la", PartOfSpeech: "noun (n gen)", Definition: "Latin (la/lat): of the drama / play ('dramatis personae' = the characters of a play or novel)."},
	{Word: "personae", Language: "la", PartOfSpeech: "noun (f pl)", Definition: "Latin (la/lat): masks, roles, characters ('dramatis personae')."},
	{Word: "persona", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): theatrical mask, character, person."},
	{Word: "opus", Language: "la", PartOfSpeech: "noun (n)", Definition: "Latin (la/lat): work, artistic composition ('magnum opus' = great work)."},
	{Word: "magnum", Language: "la", PartOfSpeech: "adj (n)", Definition: "Latin (la/lat): great, large (neuter of 'magnus')."},
	{Word: "magnus", Language: "la", PartOfSpeech: "adj", Definition: "Latin (la/lat): great, large, mighty."},
	{Word: "major", Language: "la", PartOfSpeech: "adj", Definition: "Latin (la/lat): greater, larger (comparative of 'magnus'; e.g. Ursa Major)."},
	{Word: "minor", Language: "la", PartOfSpeech: "adj", Definition: "Latin (la/lat): smaller, lesser (comparative of 'parvus'; e.g. Ursa Minor)."},
	{Word: "ursa", Language: "la", PartOfSpeech: "noun (f)", Definition: "Latin (la/lat): she-bear (as in constellations Ursa Major and Ursa Minor)."},
	{Word: "draco", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): dragon, serpent (constellation Draco)."},
	{Word: "nihil", Language: "la", PartOfSpeech: "pron", Definition: "Latin (la/lat): nothing ('ex nihilo' = out of nothing)."},
	{Word: "omnia", Language: "la", PartOfSpeech: "adj (n pl)", Definition: "Latin (la/lat): all things, everything ('amor vincit omnia')."},
	{Word: "semper", Language: "la", PartOfSpeech: "adv", Definition: "Latin (la/lat): always, ever ('semper fidelis')."},
	{Word: "ergo", Language: "la", PartOfSpeech: "adv/conj", Definition: "Latin (la/lat): therefore, consequently ('cogito, ergo sum')."},
	{Word: "quod", Language: "la", PartOfSpeech: "pron/conj", Definition: "Latin (la/lat): which, that, because ('quod erat demonstrandum' = Q.E.D.)."},
	{Word: "quid", Language: "la", PartOfSpeech: "pron", Definition: "Latin (la/lat): what? something ('quid pro quo' = something for something)."},
	{Word: "sine", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): without ('sine qua non' = indispensable condition)."},
	{Word: "cum", Language: "la", PartOfSpeech: "prep/conj", Definition: "Latin (la/lat): with; when, since ('cum laude' = with praise)."},
	{Word: "pro", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): for, on behalf of, in front of ('pro tempore' / 'pro tem')."},
	{Word: "contra", Language: "la", PartOfSpeech: "prep/adv", Definition: "Latin (la/lat): against, opposite to."},
	{Word: "inter", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): between, among ('inter alia' = among other things)."},
	{Word: "intra", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): within, inside."},
	{Word: "extra", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): outside, beyond."},
	{Word: "ante", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): before, in front of ('ante meridiem' = a.m.)."},
	{Word: "post", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): after, behind ('post meridiem' = p.m.; 'post mortem')."},
	{Word: "sub", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): under, beneath ('sub rosa' = in secret)."},
	{Word: "super", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): above, over, upon."},
	{Word: "ad", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): to, toward, at ('ad hoc', 'ad infinitum', 'ad nauseam')."},
	{Word: "ex", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): out of, from ('ex libris' = from the books/library of)."},
	{Word: "in", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): in, into, on ('in situ', 'in media res', 'in vino veritas')."},
	{Word: "per", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): through, by means of ('per se', 'per capita')."},
	{Word: "de", Language: "la", PartOfSpeech: "prep", Definition: "Latin (la/lat): down from, concerning, of ('de facto', 'de jure')."},
	{Word: "est", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): is, exists (3rd sg. present of 'esse'; 'id est' = i.e.)."},
	{Word: "sunt", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): are, exist (3rd pl. present of 'esse')."},
	{Word: "esse", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): to be, to exist."},
	{Word: "fiat", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): let it be done / let there be (3rd sg. subjunctive of 'fieri')."},
	{Word: "carpe", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): pluck, seize ('carpe diem' = seize the day)."},
	{Word: "diem", Language: "la", PartOfSpeech: "noun (m acc)", Definition: "Latin (la/lat): day (accusative of 'dies'; 'carpe diem')."},
	{Word: "memento", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): remember! ('memento mori')."},
	{Word: "mori", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): to die."},
	{Word: "cogito", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): I think, I ponder ('cogito, ergo sum')."},
	{Word: "veni", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): I came ('veni, vidi, vici')."},
	{Word: "vidi", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): I saw ('veni, vidi, vici')."},
	{Word: "vici", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): I conquered ('veni, vidi, vici')."},
	{Word: "non", Language: "la", PartOfSpeech: "adv", Definition: "Latin (la/lat): not ('non sequitur' = it does not follow)."},
	{Word: "sed", Language: "la", PartOfSpeech: "conj", Definition: "Latin (la/lat): but, yet."},
	{Word: "vel", Language: "la", PartOfSpeech: "conj", Definition: "Latin (la/lat): or, even."},
	{Word: "aut", Language: "la", PartOfSpeech: "conj", Definition: "Latin (la/lat): or (exclusive: 'aut... aut...' = either... or...)."},
	{Word: "ut", Language: "la", PartOfSpeech: "conj", Definition: "Latin (la/lat): as, so that, in order that."},
	{Word: "sic", Language: "la", PartOfSpeech: "adv", Definition: "Latin (la/lat): thus, so, in this manner ('sic transit gloria mundi'; editorial '[sic]')."},
	{Word: "hoc", Language: "la", PartOfSpeech: "pron", Definition: "Latin (la/lat): this ('ad hoc' = for this specific purpose)."},
	{Word: "status", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): state, condition, standing ('status quo')."},
	{Word: "quo", Language: "la", PartOfSpeech: "pron/adv", Definition: "Latin (la/lat): in which, whither ('status quo', 'quo vadis?')."},
	{Word: "bona", Language: "la", PartOfSpeech: "adj", Definition: "Latin (la/lat): good ('bona fide' = genuine, in good faith)."},
	{Word: "fide", Language: "la", PartOfSpeech: "noun (f abl)", Definition: "Latin (la/lat): in faith / trust ('bona fide')."},
	{Word: "facto", Language: "la", PartOfSpeech: "noun (n abl)", Definition: "Latin (la/lat): in fact / deed ('de facto', 'ipso facto')."},
	{Word: "jure", Language: "la", PartOfSpeech: "noun (n abl)", Definition: "Latin (la/lat): by law / right ('de jure')."},
	{Word: "vice", Language: "la", PartOfSpeech: "noun (f abl)", Definition: "Latin (la/lat): in turn, in place of ('vice versa' = the other way round)."},
	{Word: "versa", Language: "la", PartOfSpeech: "part", Definition: "Latin (la/lat): turned ('vice versa')."},
	{Word: "caveat", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): let him/her beware ('caveat emptor' = let the buyer beware)."},
	{Word: "emptor", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): buyer, purchaser ('caveat emptor')."},
	{Word: "errata", Language: "la", PartOfSpeech: "noun (n pl)", Definition: "Latin (la/lat): errors, mistakes (pl. of 'erratum', printed list of book corrections)."},
	{Word: "addenda", Language: "la", PartOfSpeech: "noun (n pl)", Definition: "Latin (la/lat): things to be added (pl. of 'addendum')."},
	{Word: "corrigenda", Language: "la", PartOfSpeech: "noun (n pl)", Definition: "Latin (la/lat): things to be corrected (pl. of 'corrigendum')."},
	{Word: "imprimatur", Language: "la", PartOfSpeech: "verb", Definition: "Latin (la/lat): let it be printed — official licence to print a book."},
	{Word: "nihil obstat", Language: "la", PartOfSpeech: "phrase", Definition: "Latin (la/lat): nothing stands in the way — official censor approval for publication."},
	{Word: "ex libris", Language: "la", PartOfSpeech: "phrase", Definition: "Latin (la/lat): from the books / library of (used on bookplates)."},
	{Word: "finem", Language: "la", PartOfSpeech: "noun (m acc)", Definition: "Latin (la/lat): end, boundary ('ad finem')."},
	{Word: "finis", Language: "la", PartOfSpeech: "noun (m)", Definition: "Latin (la/lat): the end, conclusion (traditionally printed at the end of a book)."},

	// --- West Slavic & Interslavic (Polish pl/pol · Czech cs/ces · Slovak sk/slk · Interslavic isv) ---
	{Word: "książka", Language: "pl", PartOfSpeech: "noun (f)", Definition: "Polish (pl/pol): book (Latin alphabet — Catholic West Slavic heritage)."},
	{Word: "słowo", Language: "pl", PartOfSpeech: "noun (n)", Definition: "Polish (pl/pol): word."},
	{Word: "słownik", Language: "pl", PartOfSpeech: "noun (m)", Definition: "Polish (pl/pol): dictionary."},
	{Word: "wydawnictwo", Language: "pl", PartOfSpeech: "noun (n)", Definition: "Polish (pl/pol): publishing house, publisher."},
	{Word: "dziękuję", Language: "pl", PartOfSpeech: "verb", Definition: "Polish (pl/pol): thank you."},
	{Word: "proszę", Language: "pl", PartOfSpeech: "verb", Definition: "Polish (pl/pol): please / you're welcome."},
	{Word: "kniha", Language: "cs", PartOfSpeech: "noun (f)", Definition: "Czech / Slovak (cs/ces · sk/slk): book."},
	{Word: "slovník", Language: "cs", PartOfSpeech: "noun (m)", Definition: "Czech / Slovak (cs/ces · sk/slk): dictionary."},
	{Word: "děkuji", Language: "cs", PartOfSpeech: "verb", Definition: "Czech (cs/ces): thank you."},
	{Word: "překlad", Language: "cs", PartOfSpeech: "noun (m)", Definition: "Czech (cs/ces): translation."},
	{Word: "vydavatelství", Language: "cs", PartOfSpeech: "noun (n)", Definition: "Czech (cs/ces): publishing house."},
	{Word: "ďakujem", Language: "sk", PartOfSpeech: "verb", Definition: "Slovak (sk/slk): thank you."},
	{Word: "preklad", Language: "sk", PartOfSpeech: "noun (m)", Definition: "Slovak (sk/slk): translation."},
	{Word: "vydavateľstvo", Language: "sk", PartOfSpeech: "noun (n)", Definition: "Slovak (sk/slk): publishing house."},
	{Word: "kniga", Language: "isv", PartOfSpeech: "noun (f)", Definition: "Interslavic / Medžuslovjansky (isv): book (Cyrillic: книга) — pan-Slavic naturalistic auxiliary language mutually intelligible across East, West, and South Slavic speakers."},
	{Word: "medžuslovjansky", Language: "isv", PartOfSpeech: "adj/noun", Definition: "Interslavic (isv, Cyrillic: меджусловјанскы): the Interslavic zonal auxiliary language designed by Jan van Steenbergen & Vojtěch Merunka."},
	{Word: "slovo", Language: "isv", PartOfSpeech: "noun (n)", Definition: "Interslavic (isv, Cyrillic: слово): word."},
	{Word: "slovnik", Language: "isv", PartOfSpeech: "noun (m)", Definition: "Interslavic (isv, Cyrillic: словник): dictionary."},
	{Word: "pravda", Language: "isv", PartOfSpeech: "noun (f)", Definition: "Interslavic / Pan-Slavic (isv, Cyrillic: правда): truth, justice."},
	{Word: "hvala", Language: "isv", PartOfSpeech: "noun/interj", Definition: "Interslavic / South Slavic (isv, Cyrillic: хвала): thank you, praise."},
}

var (
	multiLangByWord     map[string]MultiLangEntry
	multiLangByLangWord map[string]map[string]MultiLangEntry
)

func init() {
	multiLangLexicon = append(multiLangLexicon, russianLexicon...)
	multiLangByWord = make(map[string]MultiLangEntry, len(multiLangLexicon))
	multiLangByLangWord = make(map[string]map[string]MultiLangEntry, 12)
	addLangEntry := func(langKey, wordKey string, e MultiLangEntry) {
		if multiLangByLangWord[langKey] == nil {
			multiLangByLangWord[langKey] = make(map[string]MultiLangEntry)
		}
		if _, exists := multiLangByLangWord[langKey][wordKey]; !exists {
			multiLangByLangWord[langKey][wordKey] = e
		}
	}
	for _, e := range multiLangLexicon {
		key := strings.ToLower(e.Word)
		if _, exists := multiLangByWord[key]; !exists {
			multiLangByWord[key] = e
		}
		lk := strings.ToLower(e.Language)
		addLangEntry(lk, key, e)
		if strings.HasPrefix(lk, "en-") {
			addLangEntry("en", key, e)
		}
	}
}

// SearchLexicon filters the built-in multi-language & English publishing dictionaries by language and query.
func SearchLexicon(lang, query string) []MultiLangEntry {
	q := strings.ToLower(strings.TrimSpace(query))
	l := strings.ToLower(strings.TrimSpace(lang))
	out := make([]MultiLangEntry, 0, 64)

	if l == "" || l == "all" || l == "en" || l == "en-gb" || l == "en-us" {
		if l == "" || l == "all" || l == "en" {
			for w, e := range builtIn {
				if q == "" || strings.Contains(w, q) || strings.Contains(strings.ToLower(e.def), q) {
					out = append(out, MultiLangEntry{
						Word:         w,
						Language:     "en",
						PartOfSpeech: e.pos,
						Definition:   e.def,
					})
				}
			}
		}
	}

	if l == "eo" {
		eoItems := SearchEsperantoVortaro(query, 250)
		seenEO := make(map[string]bool, len(eoItems))
		for _, it := range eoItems {
			seenEO[strings.ToLower(it.Word)] = true
		}
		for _, e := range multiLangLexicon {
			if strings.ToLower(e.Language) != "eo" {
				continue
			}
			if seenEO[strings.ToLower(e.Word)] {
				continue
			}
			if q == "" || strings.Contains(strings.ToLower(e.Word), q) || strings.Contains(strings.ToLower(e.Definition), q) || strings.Contains(strings.ToLower(e.Variant), q) {
				if IsUnuaLibroWord(e.Word) || AnalyzeEsperantoWord(e.Word).UnuaLibro {
					e.UnuaLibro = true
				}
				eoItems = append(eoItems, e)
			}
		}
		if len(eoItems) > 250 {
			return eoItems[:250]
		}
		return eoItems
	}

	// Dedicated Original Zamenhof Unua Libro (1887) Vortaro filter
	if l == "eo-1887" {
		items := SearchUnuaLibroVortaro(query, 1000)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Dedicated Complete 1905 Fundamento Universala Vortaro filter
	if l == "eo-1905" {
		items := SearchUniversalaVortaro1905(query, 600)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Dedicated Modern Esperanto Vocabulary & Phrases filter
	if l == "eo-modern" {
		items := SearchModernEsperantoPhrases(query, 400)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Include full Esperanto Vortaro + predictive hits when searching "all"
	if l == "" || l == "all" {
		eoLimit := 60
		if q != "" {
			eoLimit = 120
		}
		eoItems := SearchEsperantoVortaro(query, eoLimit)
		out = append(out, eoItems...)
	}

	for _, e := range multiLangLexicon {
		if l != "" && l != "all" && strings.ToLower(e.Language) != l {
			if !(l == "el" && e.Language == "grc") &&
				!(l == "en" && (e.Language == "en-GB" || e.Language == "en-US")) &&
				!((l == "pt-pt" || l == "pt-br") && e.Language == "pt") &&
				!(l == "es" && (e.Language == "es-ES" || e.Language == "es-419")) &&
				!((l == "es-es" || l == "es-419" || l == "es-mx" || l == "es-ar") && e.Language == "es") {
				continue
			}
		}
		if e.Language == "eo" && !e.UnuaLibro {
			if IsUnuaLibroWord(e.Word) || AnalyzeEsperantoWord(e.Word).UnuaLibro {
				e.UnuaLibro = true
			}
		}
		if q == "" || strings.Contains(strings.ToLower(e.Word), q) || strings.Contains(strings.ToLower(e.Definition), q) || strings.Contains(strings.ToLower(e.Variant), q) {
			out = append(out, e)
		}
	}

	// Keep predictive Esperanto match pinned at the very top when searching All with a query
	sort.SliceStable(out, func(i, j int) bool {
		pi := strings.HasPrefix(out[i].Variant, "Predictive")
		pj := strings.HasPrefix(out[j].Variant, "Predictive")
		if pi != pj {
			return pi
		}
		if out[i].Language != out[j].Language {
			return out[i].Language < out[j].Language
		}
		return strings.ToLower(out[i].Word) < strings.ToLower(out[j].Word)
	})
	if len(out) > 250 {
		return out[:250]
	}
	return out
}

func esperantoStemCandidates(w string) []string {
	var out []string
	// Strip accusative -n and plural -j
	base := strings.TrimSuffix(w, "jn")
	if base != w {
		out = append(out, base)
	}
	base2 := strings.TrimSuffix(w, "n")
	if base2 != w {
		out = append(out, base2)
	}
	base3 := strings.TrimSuffix(w, "j")
	if base3 != w {
		out = append(out, base3)
	}
	// Verb tenses (-as, -is, -os, -us, -u) -> infinitive -i
	for _, suf := range []string{"as", "is", "os", "us", "u"} {
		if strings.HasSuffix(w, suf) && len(w) > len(suf)+2 {
			out = append(out, w[:len(w)-len(suf)]+"i")
		}
	}
	return out
}

var (
	reDictStripStyleScript = regexp.MustCompile(`(?is)<(script|style)[^>]*>.*?</(script|style)>`)
	reDictStripTags        = regexp.MustCompile(`<[^>]+>`)
	reDictWord             = regexp.MustCompile(`[\p{L}][\p{L}'’-]{3,}`)
)

// ImportEPUBVocabulary scans a folder of .epub files (or a single .epub) and indexes
// literary vocabulary words into SQLite's custom_dictionary with source context.
func ImportEPUBVocabulary(store *db.Store, pathOrDir string, maxNewWords int) (int, int, error) {
	if store == nil {
		return 0, 0, fmt.Errorf("database store unavailable")
	}
	if maxNewWords <= 0 {
		maxNewWords = 1500
	}
	info, err := os.Stat(pathOrDir)
	if err != nil {
		return 0, 0, err
	}
	var epubs []string
	if info.IsDir() {
		_ = filepath.WalkDir(pathOrDir, func(p string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() && strings.EqualFold(filepath.Ext(p), ".epub") {
				epubs = append(epubs, p)
			}
			return nil
		})
	} else if strings.EqualFold(filepath.Ext(pathOrDir), ".epub") {
		epubs = append(epubs, pathOrDir)
	}
	if len(epubs) == 0 {
		return 0, 0, fmt.Errorf("no .epub files found at %s", pathOrDir)
	}

	added := 0
	seen := make(map[string]bool)
	for _, ep := range epubs {
		if added >= maxNewWords {
			break
		}
		zr, zerr := zip.OpenReader(ep)
		if zerr != nil {
			continue
		}
		bookLabel := strings.TrimSuffix(filepath.Base(ep), filepath.Ext(ep))
		for _, f := range zr.File {
			if added >= maxNewWords {
				break
			}
			ext := strings.ToLower(filepath.Ext(f.Name))
			if ext != ".xhtml" && ext != ".html" && ext != ".htm" {
				continue
			}
			rc, oerr := f.Open()
			if oerr != nil {
				continue
			}
			raw, _ := io.ReadAll(io.LimitReader(rc, 2*1024*1024))
			_ = rc.Close()

			plain := reDictStripTags.ReplaceAllString(reDictStripStyleScript.ReplaceAllString(string(raw), " "), " ")
			for _, m := range reDictWord.FindAllString(plain, -1) {
				if added >= maxNewWords {
					break
				}
				w := strings.ToLower(strings.TrimFunc(m, func(r rune) bool { return !unicode.IsLetter(r) }))
				if len(w) < 5 || seen[w] {
					continue
				}
				seen[w] = true
				if _, ok := builtIn[w]; ok {
					continue
				}
				if _, ok := multiLangByWord[w]; ok {
					continue
				}
				if _, exists := store.LookupCustomWord(w); exists {
					continue
				}
				if err := store.SaveCustomWord(w, "corpus", fmt.Sprintf("Indexed from EPUB corpus (%s). Edit to add a custom glossary definition.", bookLabel)); err == nil {
					added++
				}
			}
		}
		_ = zr.Close()
	}
	return len(epubs), added, nil
}
