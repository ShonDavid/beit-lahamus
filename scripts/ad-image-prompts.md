# Advertising image prompts

The original campaign images were generated with Cursor `GenerateImage`, then resized and encoded to WebP via `sharp`. The current campaigns retain the six FERRENHEIT WebPs. The five newer brands use JPEGs.

| Placement | Generated ratio | Final size |
|-----------|-----------------|------------|
| Landscape | 4:3 | 1536 × 1024 WebP |
| Portrait | 3:4 | 1024 × 1536 WebP |

Assets live in `public/assets/ads/{advertiser}-{campaign}-{landscape|portrait}.webp`.

Shared constraints used in every prompt:
photorealistic commercial photography; no embedded text/logos/lettering; no collage or cartoon; original product designs except the explicitly requested FERRENHEIT/Fahrenheit bottle parody; realistic ferret anatomy when ferrets appear.


## FERRENHEIT bottle revision

Edited all six FERRENHEIT assets with the built-in image generation tool. Each original image was supplied as the edit target; only the bottle and its corresponding reflection/shadow were requested to change. Final images are encoded as WebP at the existing landscape/portrait dimensions.

Prompt shared across ORIGINAL, INTENSE, and PRIVATE COLLECTION, in both orientations:

> Use case: precise-object-edit. Edit the supplied existing FERRENHEIT satirical perfume advertisement. Change ONLY the perfume bottle and its matching reflection/shadow. The joke requires a clearly recognizable parody of the classic Dior Fahrenheit eau de toilette bottle: smooth upright elongated oval flask, rounded shoulders, subtly flattened front, dark burgundy-red top grading through vivid red to translucent amber-yellow at the bottom, simple black cylindrical cap with softly rounded top, no facets, no square decanter, no crystal stopper, no ornate gold neck. Print the parody name exactly "FERRENHEIT" in small elegant white uppercase lettering centered on the bottle, with small "EAU DE FERRET" beneath; do not write Dior. Preserve the existing ferret, its face/anatomy/clothing, pose, scenery, marble, velvet, dramatic luxurious light, camera framing and original image aspect ratio. Keep bottle scale and position appropriate to original. Photorealistic premium product photography. Return a single edited image, no collage.

Each call appends its campaign name and orientation.

## New campaign images

The built-in ImageGen tool generated one square contact sheet per brand. Each sheet used four equal panels with hard divisions at 50% width and height and no margins. The first three panels, in reading order from the top left, each show an independent premium photorealistic advertisement with a centered hero object and room for cropping. The bottom right is a plain backdrop. The brief excluded letters, words, numerals, logos and watermarks.

| Brand | First scene | Second scene | Third scene |
| --- | --- | --- | --- |
| סתם AI | Chrome AI server with a blank illuminated display in a venture studio | Ceramic tiles beside a chrome server in a warehouse | Ferret in a boardroom facing a projector with recursively nested slides |
| מי ברז פרימיום | Glass bottle below a chrome tap in a cyan set | Glass of water left overnight on a nightstand in dawn light | Chrome faucet pouring into a glass bottle in a teal kitchen |
| בערך | Steel wristwatch with a broad dial segment on navy velvet | Luxury wristwatch with miniature sun and moon sculptures | Gold watch with exposed gears in a display case |
| המכון הישראלי לתקינות בננות | Curved banana measured with a caliper in a standards lab | Straight banana on an appeals desk with paper and rubber stamp | Three gloved hands examining a banana beside a gold inspection seal |
| המועצה הלאומית לעיגול פינות | Rounded concrete cube outside a government office | Civil servant counting rounded stones with an abacus | Ferret safety inspector examining a sharp cabinet corner |

The panels were cropped individually to 3:2 landscape and 2:3 portrait. The resulting JPEGs are in `public/assets/ads/`.
