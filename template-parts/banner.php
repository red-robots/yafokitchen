<?php
if( $banner = get_field('banner') ) {
	// Accessibility: the banner sits between the header and <main>, so give
	// it a landmark of its own; the image uses the attachment's alt text
	// (alt="" if none, so the file title isn't read out). No visual change.
	$banner_alt = isset( $banner['alt'] ) ? $banner['alt'] : '';
	?>
<div class="banner clear" role="region" aria-label="Page banner">
	<img src="<?php echo $banner['url'] ?>" alt="<?php echo esc_attr( $banner_alt ) ?>" title="<?php echo esc_attr( $banner['title'] ) ?>" />
</div>
<?php } ?>
