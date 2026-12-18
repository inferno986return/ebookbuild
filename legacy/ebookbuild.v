/* ebookbuild.v - An implementation of ebookbuild in V.
   (C) Motley Press 2025
*/

import json
import os
import time

// ==========================================
// 1. Helper Structs for Nested JSON Objects
// ==========================================

struct Layout {
	type_name string [json: "type"] // Maps "type": "Reflowable"
}

struct Collection {
	enable_collection  string [json: "enableCollection"]
	name               string
	alternative_script string [json: "alternativeScript"]
	file_as            string [json: "fileAs"]
	type_name          string [json: "type"]
	position           string
}

struct Page {
	page_name   string [json: "pageName"]
	file_name   string [json: "fileName"]
	type_name   string [json: "type"] 
	subheadings []Page
}

// ==========================================
// 2. Section Structs (Matching metadata.json)
// ==========================================

struct FolderMetadata {
	container_folder string [json: "containerFolder"]
	css_folder       string [json: "cssFolder"]
	images_folder    string [json: "imagesFolder"]
	fonts_folder     string [json: "fontsFolder"]
	playback_folder  string [json: "playbackFolder"]
}

struct TechnicalMetadata {
	epub_cover        string [json: "epubCover"]
	file_name         string [json: "fileName"]
	epub_version      f32    [json: "epubVersion"]
	layout            Layout [json: "layout"]         // Nested Object
	enable_ncx        string [json: "enableNcx"]
	nav_doc_file      string [json: "navDocFile"]
	toc_title         string [json: "tocTitle"]
	last_modified     string [json: "lastModified"]
	opf_name          string [json: "opfName"]
	compression_level int    [json: "compressionLevel"]
}

struct MinificationMetadata {
	copyright_notice        string [json: "copyrightNotice"]
	minify_xhtml_copyright  string [json: "minifyXHTMLcopyright"]
	minify_xhtml_whitespace string [json: "minifyXHTMLwhitespace"]
	minify_xhtml_comments   string [json: "minifyXHTMLcomments"]
	minify_css_copyright    string [json: "minifyCSScopyright"]
	minify_css_whitespace   string [json: "minifyCSSwhitespace"]
	minify_css_classes      string [json: "minifyCSSclasses"]
	minify_css_comments     string [json: "minifyCSScomments"]
}

struct FingerprintingMetadata {
	enable_checksums string [json: "enableChecksums"]
}

struct BookMetadata {
	title             string     [json: "title"]
	title_short       string     [json: "titleShort"]
	creator1          string
	creator1_role     string     [json: "creator1Role"]
	contributor1      string
	contributor1_role string     [json: "contributor1Role"]
	subject           string
	publisher         string
	isbn              string     [json: "ISBN"]
	asin              string     [json: "ASIN"]
	language          string
	rights            string
	date              string
	collection        Collection [json: "collection"]  // Nested Object
	source_urn        string     [json: "sourceUrn"]
	source_isbn       string     [json: "sourceISBN"]
	description       string
}

struct GuideMetadata {
	enable_guide       string [json: "enableGuide"]
	start_reading_file string [json: "startReadingfile"]
	start_reading_page string [json: "startReadingpage"]
	toc_file           string [json: "tocFile"]
	toc_page           string [json: "tocPage"]
	front_cover_file   string [json: "frontCoverfile"]
	front_cover_page   string [json: "frontCoverpage"]
}

struct PageContent {
	pages []Page [json: "pages"]
}

// ==========================================
// 3. Master Struct (Uses Embedding)
// ==========================================

struct Metadata {
	FolderMetadata
	TechnicalMetadata
	MinificationMetadata
	FingerprintingMetadata
	BookMetadata
	GuideMetadata
	PageContent
}

// ==========================================
// 4. Manifest Structures & Constants
// ==========================================

struct ManifestItem {
	id         string
	href       string
	media_type string
	properties string
}

const supported_assets = {
	'.css':   'text/css',
	'.jpg':   'image/jpeg',
	'.jpeg':  'image/jpeg',
	'.png':   'image/png',
	'.gif':   'image/gif',
	'.svg':   'image/svg+xml',
	'.webp':  'image/webp',
	'.ttf':   'font/truetype',
	'.otf':   'font/opentype',
	'.woff':  'font/woff',
	'.woff2': 'font/woff2',
	'.mp3':   'audio/mpeg',
	'.mp4':   'video/mp4',
	'.m4a':   'audio/mp4',
	'.opus':  'audio/opus',
	'.smil':  'application/smil+xml',
	'.pls':   'application/pls+xml'
}

// ==========================================
// 5. Main Execution
// ==========================================

fn main() {
	println('ebookbuild (V implementation) starting...')

	// --- Step A: Load and Parse metadata.json ---
	metadata_file := 'metadata.json'
	if !os.exists(metadata_file) {
		eprintln('FATAL ERROR: ${metadata_file} not found.')
		exit(1)
	}

	raw_json := os.read_file(metadata_file) or {
		eprintln('Error reading ${metadata_file}: ${err}')
		return
	}

	// Decode JSON into our Master Metadata struct
	data := json.decode(Metadata, raw_json) or {
		eprintln('Failed to parse JSON: ${err}')
		return
	}

	println('✅ Metadata loaded: "${data.title}"')
	println('   Target File: ${data.file_name}.epub')
	println('   Version: ${data.epub_version}')

	// --- Step B: Check Mimetype ---
	check_mimetype()

	// --- Step C: Build Manifest ---
	// If the container folder doesn't exist yet, we warn the user
	if !os.exists(data.container_folder) {
		println('⚠️ Warning: Container folder "${data.container_folder}" not found. Manifest will be empty.')
	} else {
		manifest_items := build_manifest(data)
		// Debug print to show it worked
		println('   Manifest contains ${manifest_items.len} items.')
		/* // Uncomment to see list of files found:
		for item in manifest_items {
			println('   - [${item.id}] ${item.href}')
		} 
		*/
	}
}

// ==========================================
// 6. Helper Functions
// ==========================================

fn check_mimetype() {
	mimetype_filename := 'mimetype'
	expected_mimetype := 'application/epub+zip'
	mut write_mimetype := true

	if os.exists(mimetype_filename) {
		content := os.read_file(mimetype_filename) or {
			eprintln('Error reading mimetype file: ${err}')
			return
		}
		
		if content == expected_mimetype {
			println('✅ Mimetype file is valid.')
			write_mimetype = false
		} else {
			println('⚠️ Mimetype content mismatch. Correcting...')
		}
	} else {
		println('ℹ️ Mimetype file missing. Generating...')
	}

	if write_mimetype {
		os.write_file(mimetype_filename, expected_mimetype) or {
			panic('Failed to write mimetype file: ${err}')
		}
		println('✅ Mimetype file created.')
	}
}

fn build_manifest(data Metadata) []ManifestItem {
	println('Building manifest...')
	mut items := []ManifestItem{}
	mut seen_files := map[string]bool{} // To avoid duplicates

	// --- Loop 1: XHTML Pages (from metadata.json) ---
	for i, page in data.pages {
		base_filename := page.file_name.split('#')[0]
		
		if base_filename !in seen_files {
			page_id := 'xhtml${i}'
			items << ManifestItem{
				id: page_id
				href: base_filename
				media_type: 'application/xhtml+xml'
			}
			seen_files[base_filename] = true
		}
	}

	// --- Loop 2: Asset Files (from Folders) ---
	mut all_files := get_all_files_recursive(data.container_folder)
	all_files.sort() // Ensure consistent order

	mut asset_counters := map[string]int{}

	for full_path in all_files {
		ext := os.file_ext(full_path).to_lower()
		
		if ext in supported_assets {
			// Calculate relative path (href)
			rel_path := full_path.replace('${data.container_folder}/', '').replace('\\', '/')
			
			// Skip if this file is already in the manifest (e.g. it was in the pages list)
			if rel_path in seen_files { continue }

			mut item_id := ''
			mut props := ''

			// Check for Cover Image
			if os.file_name(full_path) == data.epub_cover {
				item_id = 'cover-image'
				props = 'cover-image'
			} else {
				// Generate ID: e.g. "css" + counter
				prefix := ext.replace('.', '')
				count := asset_counters[prefix]
				item_id = '${prefix}${count}'
				asset_counters[prefix] = count + 1
			}

			items << ManifestItem{
				id: item_id
				href: rel_path
				media_type: supported_assets[ext]
				properties: props
			}
		}
	}

	return items
}

fn get_all_files_recursive(dir string) []string {
	mut files := []string{}
	if !os.is_dir(dir) { return files }

	items := os.ls(dir) or { return files }
	for item in items {
		full_path := os.join_path(dir, item)
		if os.is_dir(full_path) {
			files << get_all_files_recursive(full_path)
		} else {
			files << full_path
		}
	}
	return files
}

// Generates a clean ID from a filename (Python: create_page_id)
fn create_id(filename string) string {
	base := filename.split('#')[0] // Remove anchors
	clean := base.replace('.xhtml', '').replace('.html', '').replace('-', '')
	return clean
}

fn generate_content_opf(data Metadata, manifest []ManifestItem) string {
    println('Generating content.opf via Template...')
    
    // 1. Prepare variables needed by the template
    // (Variables used in the template must be declared in this scope)
    now := time.now().utc()
    modified_date := now.format_ss_micro().split('.')[0] + 'Z'
    
    // 2. Render the template
    // $tmpl compiles the file at 'templates/content.opf.xml' and returns a string
    return $tmpl('templates/content.opf.xml')
}

fn generate_container_xml(data Metadata) string {
	println('Generating META-INF/container.xml via Template...')
	
	// 1. Define variables used in the template
	// The template needs '@{full_path}', so we must define 'full_path' here.
	full_path := '${data.container_folder}/${data.opf_name}'

	// 2. Compile and render the template
	// V embeds 'templates/container.xml' directly into your executable.
	return $tmpl('templates/container.xml')
}