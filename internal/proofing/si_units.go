package proofing

import (
	"fmt"
	"regexp"
	"strings"
)

type siUnitFix struct {
	canonical string
	note      string
	extraSugg []string
}

// BIPM SI Brochure capitalisation rules for SI prefixes (k/m/µ/n/p lowercase; M/G/T/P/E uppercase)
// and SI derived / base unit symbols named after scientists (A, V, W, Hz, Pa, N, J, C, Ω, F, T, Wb, Bq, Sv, Gy, K).
var siUnitTable = map[string]siUnitFix{
	// Electric current (Amp / A)
	"amp":  {canonical: "Amp", note: "SI unit of electric current (named after André-Marie Ampère) — capitalise as Amp (or SI symbol A).", extraSugg: []string{"A"}},
	"amps": {canonical: "Amps", note: "SI unit of electric current (named after André-Marie Ampère) — capitalise as Amps (or SI symbol A).", extraSugg: []string{"A"}},
	// SI Prefixes (kilo-, centi-, milli-, micro-, mega-, giga-, tera-)
	"Km":  {canonical: "km", note: "SI prefix kilo- is always lowercase 'k' (km = kilometre; uppercase K means Kelvin)."},
	"KM":  {canonical: "km", note: "SI prefix kilo- and metre are both lowercase: km."},
	"Kg":  {canonical: "kg", note: "SI base unit kilogram uses lowercase prefix and symbol: kg (not Kg)."},
	"KG":  {canonical: "kg", note: "SI base unit kilogram is written lowercase: kg."},
	"Cm":  {canonical: "cm", note: "SI prefix centi- and metre are lowercase: cm."},
	"CM":  {canonical: "cm", note: "SI centimetre is lowercase: cm."},
	"Mm":  {canonical: "mm", note: "SI prefix milli- is lowercase 'm' (mm = millimetre; Mm means megametre = 1,000 km!)."},
	"MM":  {canonical: "mm", note: "SI millimetre is lowercase: mm."},
	"Mg":  {canonical: "mg", note: "SI prefix milli- is lowercase 'm' (mg = milligram; Mg means megagram = 1 tonne!)."},
	"MG":  {canonical: "mg", note: "SI milligram is lowercase: mg."},
	"Ml":  {canonical: "mL", note: "SI prefix milli- is lowercase 'm'; litre is L (mL = millilitre; ML means megalitre!).", extraSugg: []string{"ml"}},
	"ML":  {canonical: "mL", note: "SI millilitre uses lowercase milli- prefix: mL (uppercase ML means megalitre!).", extraSugg: []string{"ml"}},
	"um":  {canonical: "µm", note: "SI prefix micro- uses the Greek mu symbol: µm (micrometre)."},
	"us":  {canonical: "µs", note: "SI prefix micro- uses the Greek mu symbol: µs (microsecond)."},
	"uA":  {canonical: "µA", note: "SI microampere uses the Greek mu symbol and uppercase A: µA."},
	"mA":  {canonical: "mA", note: ""},
	"ma":  {canonical: "mA", note: "SI milliampere uses lowercase milli- and uppercase Ampere symbol: mA."},
	// SI Derived Units (Hertz, Watt, Volt, Pascal, Newton, Joule, Farad, Tesla, Weber, Becquerel, Sievert, Gray, Kelvin)
	"hz":   {canonical: "Hz", note: "SI derived unit of frequency (Hertz, named after Heinrich Hertz) — capitalise as Hz."},
	"khz":  {canonical: "kHz", note: "SI prefix kilo- (lowercase k) + derived unit Hertz (Hz): kHz."},
	"Khz":  {canonical: "kHz", note: "SI prefix kilo- (lowercase k) + derived unit Hertz (Hz): kHz."},
	"KHz":  {canonical: "kHz", note: "SI prefix kilo- is always lowercase 'k': kHz."},
	"mhz":  {canonical: "MHz", note: "SI prefix mega- (uppercase M) + derived unit Hertz (Hz): MHz."},
	"Mhz":  {canonical: "MHz", note: "SI prefix mega- (uppercase M) + derived unit Hertz (Hz): MHz."},
	"ghz":  {canonical: "GHz", note: "SI prefix giga- (uppercase G) + derived unit Hertz (Hz): GHz."},
	"Ghz":  {canonical: "GHz", note: "SI prefix giga- (uppercase G) + derived unit Hertz (Hz): GHz."},
	"kw":   {canonical: "kW", note: "SI prefix kilo- (lowercase k) + derived unit Watt (uppercase W): kW."},
	"Kw":   {canonical: "kW", note: "SI prefix kilo- (lowercase k) + derived unit Watt (uppercase W): kW."},
	"KW":   {canonical: "kW", note: "SI prefix kilo- is always lowercase 'k': kW."},
	"kwh":  {canonical: "kWh", note: "SI kilowatt-hour uses lowercase k, uppercase W, lowercase h: kWh."},
	"Kwh":  {canonical: "kWh", note: "SI kilowatt-hour uses lowercase k, uppercase W, lowercase h: kWh."},
	"KWh":  {canonical: "kWh", note: "SI prefix kilo- is always lowercase 'k': kWh."},
	"KWH":  {canonical: "kWh", note: "SI kilowatt-hour is written kWh."},
	"mw":   {canonical: "MW", note: "SI power unit: capitalise Watt as W (MW = megawatt, mW = milliwatt).", extraSugg: []string{"mW"}},
	"Mw":   {canonical: "MW", note: "SI derived unit Watt is uppercase W: MW (megawatt)."},
	"kv":   {canonical: "kV", note: "SI prefix kilo- (lowercase k) + derived unit Volt (uppercase V): kV."},
	"Kv":   {canonical: "kV", note: "SI prefix kilo- (lowercase k) + derived unit Volt (uppercase V): kV."},
	"KV":   {canonical: "kV", note: "SI prefix kilo- is always lowercase 'k': kV."},
	"mv":   {canonical: "mV", note: "SI derived unit Volt is uppercase V: mV (millivolt).", extraSugg: []string{"MV"}},
	"kpa":  {canonical: "kPa", note: "SI prefix kilo- (lowercase k) + derived unit Pascal (Pa): kPa."},
	"Kpa":  {canonical: "kPa", note: "SI prefix kilo- (lowercase k) + derived unit Pascal (Pa): kPa."},
	"KPa":  {canonical: "kPa", note: "SI prefix kilo- is always lowercase 'k': kPa."},
	"mpa":  {canonical: "MPa", note: "SI prefix mega- (uppercase M) + derived unit Pascal (Pa): MPa."},
	"Mpa":  {canonical: "MPa", note: "SI prefix mega- (uppercase M) + derived unit Pascal (Pa): MPa."},
	"hpa":  {canonical: "hPa", note: "SI prefix hecto- (lowercase h) + derived unit Pascal (Pa): hPa."},
	"kj":   {canonical: "kJ", note: "SI prefix kilo- (lowercase k) + derived unit Joule (uppercase J): kJ."},
	"Kj":   {canonical: "kJ", note: "SI prefix kilo- (lowercase k) + derived unit Joule (uppercase J): kJ."},
	"KJ":   {canonical: "kJ", note: "SI prefix kilo- is always lowercase 'k': kJ."},
	"mj":   {canonical: "MJ", note: "SI prefix mega- (uppercase M) + derived unit Joule (uppercase J): MJ."},
	"kn":   {canonical: "kN", note: "SI prefix kilo- (lowercase k) + derived unit Newton (uppercase N): kN."},
	"Kn":   {canonical: "kN", note: "SI prefix kilo- (lowercase k) + derived unit Newton (uppercase N): kN."},
	"v":    {canonical: "V", note: "SI derived unit Volt (named after Alessandro Volta) is capitalised: V."},
	"w":    {canonical: "W", note: "SI derived unit Watt (named after James Watt) is capitalised: W."},
	"pa":   {canonical: "Pa", note: "SI derived unit Pascal (named after Blaise Pascal) is capitalised: Pa."},
	"n":    {canonical: "N", note: "SI derived unit Newton (named after Isaac Newton) is capitalised: N."},
	"j":    {canonical: "J", note: "SI derived unit Joule (named after James Prescott Joule) is capitalised: J."},
	"bq":   {canonical: "Bq", note: "SI derived unit Becquerel (radioactivity) is capitalised: Bq."},
	"sv":   {canonical: "Sv", note: "SI derived unit Sievert (radiation dose) is capitalised: Sv."},
	"gy":   {canonical: "Gy", note: "SI derived unit Gray (absorbed dose) is capitalised: Gy."},
	"wb":   {canonical: "Wb", note: "SI derived unit Weber (magnetic flux) is capitalised: Wb."},
	// Data storage SI prefixes (kB, MB, GB, TB)
	"kb": {canonical: "kB", note: "SI decimal kilobyte uses lowercase k and uppercase B: kB (or kb for kilobits).", extraSugg: []string{"KB"}},
	"Kb": {canonical: "kB", note: "SI prefix kilo- is lowercase 'k' and byte is uppercase 'B': kB."},
	"mb": {canonical: "MB", note: "SI decimal megabyte uses uppercase M (mega-) and uppercase B (byte): MB."},
	"Mb": {canonical: "MB", note: "Byte symbol is uppercase B (MB = megabyte; Mb = megabit)."},
	"gb": {canonical: "GB", note: "SI decimal gigabyte uses uppercase G (giga-) and uppercase B (byte): GB."},
	"Gb": {canonical: "GB", note: "Byte symbol is uppercase B (GB = gigabyte; Gb = gigabit)."},
	"tb": {canonical: "TB", note: "SI decimal terabyte uses uppercase T (tera-) and uppercase B (byte): TB."},
	"Tb": {canonical: "TB", note: "Byte symbol is uppercase B (TB = terabyte; Tb = terabit)."},
}

var (
	// Matches a number followed by a unit symbol (e.g. "13 amp", "230 v", "2.4 ghz", "10 Km", "500ml", "16 gb")
	reNumericSIUnit = regexp.MustCompile(`\b(\d+(?:[.,]\d+)?)\s*(amps?|kWh|KWh|KWH|kwh|Kwh|kHz|KHz|Khz|khz|MHz|Mhz|mhz|GHz|Ghz|ghz|kPa|KPa|Kpa|kpa|MPa|Mpa|mpa|hPa|hpa|kW|Kw|KW|kw|MW|Mw|mw|kV|Kv|KV|kv|mV|mv|kJ|Kj|KJ|kj|MJ|mj|kN|Kn|kn|Km|KM|Kg|KG|Cm|CM|Mm|MM|Mg|MG|Ml|ML|um|us|uA|ma|hz|pa|bq|sv|gy|wb|kb|Kb|mb|Mb|gb|Gb|tb|Tb|[vwjn])\b`)
	// Standalone lowercase "amp" / "amps" in prose (e.g. "a 13-amp fuse", "drawn in amps") — excludes &amp; via overlapsMasked!
	reStandaloneAmp = regexp.MustCompile(`\b(amps?)\b`)
)

func runSIUnitRules(
	sp proseSpan,
	lang string,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	if baseLangOf(lang) != "en" {
		return
	}
	flagged := make(map[int]bool)

	for _, m := range reNumericSIUnit.FindAllStringSubmatchIndex(sp.text, -1) {
		if len(m) < 6 {
			continue
		}
		fullS, fullE := m[0], m[1]
		unitS, unitE := m[4], m[5]
		if overlapsMasked(fullS, fullE) {
			continue
		}
		unit := sp.text[unitS:unitE]
		fix, ok := siUnitTable[unit]
		if !ok || fix.note == "" || fix.canonical == unit {
			continue
		}
		// Avoid false positives on single-letter prose tokens like "10 n." or "5 v." (versus/volume) when followed by a dot
		if len(unit) == 1 && unitE < len(sp.text) && sp.text[unitE] == '.' {
			continue
		}
		flagged[unitS] = true
		sugg := append([]string{fix.canonical}, fix.extraSugg...)
		addIssue("grammar", "GR-SI-UNIT", lang, sp.byteStart+unitS, sp.byteStart+unitE, unit,
			fmt.Sprintf("SI metric unit/prefix: %s", fix.note), sugg)
	}

	for _, m := range reStandaloneAmp.FindAllStringSubmatchIndex(sp.text, -1) {
		if len(m) < 4 {
			continue
		}
		uS, uE := m[2], m[3]
		if flagged[uS] || overlapsMasked(uS, uE) {
			continue
		}
		// Extra defensive check: never flag inside &amp; even if unmasked
		if uS > 0 && sp.text[uS-1] == '&' {
			continue
		}
		raw := sp.text[uS:uE]
		if strings.ToLower(raw) != raw {
			continue
		}
		fix := siUnitTable[raw]
		sugg := append([]string{fix.canonical}, fix.extraSugg...)
		addIssue("grammar", "GR-SI-UNIT", lang, sp.byteStart+uS, sp.byteStart+uE, raw,
			fmt.Sprintf("SI unit capitalisation: %s", fix.note), sugg)
	}
}
