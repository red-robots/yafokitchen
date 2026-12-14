/**
 * Accessibility behaviour for the header and links.
 *
 * Loaded after custom.js (see inc/scripts.php). Plain ES5 + jQuery 1.10, no build step.
 *
 * 1. Menus. Desktop sub-menus (768px+) were hover-only; each parent link now
 *    gets a disclosure button (aria-expanded). Closed sub-menus stay
 *    visibility:hidden (style.css). The mobile MENU button keeps
 *    aria-expanded in sync and Esc closes the menu.
 * 2. Links that open a new tab get "(opens in a new tab)" for screen readers
 *    (templates add it server-side where they can; this covers editor
 *    content and anything added by plugins) and rel="noopener".
 * 3. Order & Delivery is a real button that shows/hides its options panel.
 */
(function ($) {
	'use strict';

	var NEW_TAB_TEXT = ' (opens in a new tab)';

	function isEsc(e) { return e.key === 'Escape' || e.key === 'Esc' || e.which === 27; }

	// Visible link text without any screen-reader-only notes we added.
	function linkLabel($a) {
		var $clone = $a.clone();
		$clone.find('.new-tab-note').remove();
		return $.trim($clone.text()) || $.trim($a.attr('aria-label') || '');
	}

	/* ------------------------------------------------------------------
	 * 2. New-tab notice
	 * ------------------------------------------------------------------ */
	function markNewTabLinks(root) {
		$(root || document).find('a[target="_blank"]').each(function () {
			var $a = $(this);
			var aria = $a.attr('aria-label');
			var rel = $a.attr('rel') || '';
			if (!/\bnoopener\b/.test(rel)) { $a.attr('rel', $.trim(rel + ' noopener')); }
			if ($a.find('.new-tab-note').length || /new (tab|window)/i.test(aria || '')) { return; }
			if (aria) {
				// aria-label overrides content, so the note has to go in the label.
				$a.attr('aria-label', aria + NEW_TAB_TEXT);
			} else {
				$a.append('<span class="sr-only new-tab-note">' + NEW_TAB_TEXT + '</span>');
			}
		});
	}

	/* ------------------------------------------------------------------
	 * 1a. Desktop sub-menus (disclosure buttons)
	 * ------------------------------------------------------------------ */
	function initSubmenus() {
		var $items = $('#primary-menu > li.menu-item-has-children');

		function close($li, returnFocus) {
			$li.removeClass('submenu-open');
			var $btn = $li.children('.submenu-toggle').attr('aria-expanded', 'false');
			if (returnFocus) { $btn.focus(); }
		}

		$items.each(function (i) {
			var $li = $(this);
			var $link = $li.children('a').first();
			var $sub = $li.children('ul.sub-menu').first();
			if (!$sub.length || $li.children('.submenu-toggle').length) { return; }

			var id = $sub.attr('id') || ('primary-submenu-' + (i + 1));
			$sub.attr('id', id);

			var $btn = $('<button type="button" class="submenu-toggle" aria-expanded="false"></button>')
				.attr('aria-controls', id)
				.append($('<span class="sr-only"></span>').text(linkLabel($link) + ' submenu'));
			$link.after($btn);

			$btn.on('click', function () {
				var open = !$li.hasClass('submenu-open');
				$items.not($li).each(function () { close($(this), false); });
				$li.toggleClass('submenu-open', open);
				$btn.attr('aria-expanded', open ? 'true' : 'false');
			});

			// Mouse hover also shows the sub-menu (CSS :hover), so the toggle has
			// to say it is expanded whenever the sub-menu is actually showing.
			var syncHover = function () {
				var sub = $li.children('ul')[0];
				var cs = sub && window.getComputedStyle(sub);
				var shown = !!cs && $li.is(':hover') && cs.display !== 'none' && cs.visibility !== 'hidden';
				$btn.attr('aria-expanded', (shown || $li.hasClass('submenu-open')) ? 'true' : 'false');
			};
			$li.on('mouseenter', function () { setTimeout(syncHover, 50); setTimeout(syncHover, 400); });
			$li.on('mouseleave', function () { setTimeout(syncHover, 0); });

			$li.on('keydown', function (e) {
				if (isEsc(e) && $li.hasClass('submenu-open')) {
					e.preventDefault();
					close($li, true);
				}
			});

			// Close when keyboard focus leaves the menu item.
			$li.on('focusout', function (e) {
				var next = e.relatedTarget;
				if (next && !$.contains(this, next)) { close($li, false); }
			});
		});

		$(document).on('click', function (e) {
			$items.filter('.submenu-open').each(function () {
				if (!$.contains(this, e.target)) { close($(this), false); }
			});
		});
	}

	/* ------------------------------------------------------------------
	 * 1b. Mobile MENU button
	 * custom.js toggles the .open classes; keep aria-expanded in sync.
	 * Closed, the menu is visibility:hidden (style.css), so its links are
	 * not read or focusable.
	 * ------------------------------------------------------------------ */
	function initMobileMenu() {
		var $btn = $('#toggleMenu');
		var $nav = $('#site-navigation');
		if (!$btn.length) { return; }

		function isOpen() { return $nav.hasClass('open'); }
		function sync() { $btn.attr('aria-expanded', isOpen() ? 'true' : 'false'); }

		// Delegated handler in custom.js runs on document; ours runs after it.
		$(document).on('click', '#toggleMenu', function () { setTimeout(sync, 0); });

		$nav.on('keydown', function (e) {
			if (isEsc(e) && isOpen() && $btn.is(':visible')) {
				e.preventDefault();
				$btn.trigger('click').focus();
			}
		});
		sync();
	}

	/* ------------------------------------------------------------------
	 * 3. Order & Delivery
	 * ------------------------------------------------------------------ */
	function initOrderToggle() {
		var $btn = $('#order-toggle');
		var $panel = $('#order-options');
		if (!$btn.length || !$panel.length) { return; }

		function isOpen() { return $btn.attr('aria-expanded') === 'true'; }

		// The site's Customizer CSS can pin the bar to the bottom of the screen
		// on phones; the panel then has to open upward (see a11y.css).
		var $bar = $btn.closest('.orderBtn');
		function placePanel() {
			var bar = $bar[0];
			if (!bar) { return; }
			var pinnedLow = window.getComputedStyle(bar).position === 'fixed' &&
				bar.getBoundingClientRect().top > window.innerHeight / 2;
			$bar.toggleClass('order-dropup', pinnedLow);
			var menu = $bar.children('.topmenu')[0];
			if (pinnedLow && menu) {
				// Distance from the top of the bar to where the panel starts.
				bar.style.setProperty('--order-dropup-shift', menu.offsetTop + 'px');
			}
		}
		$(window).on('resize orientationchange', placePanel);
		placePanel();

		function open() {
			placePanel();
			$btn.attr('aria-expanded', 'true');
			$panel.addClass('open');
		}
		function close(returnFocus) {
			$btn.attr('aria-expanded', 'false');
			$panel.removeClass('open');
			if (returnFocus) { $btn.focus(); }
		}

		$btn.on('click', function (e) {
			e.preventDefault();
			if (isOpen()) { close(false); } else { open(); }
		});

		$btn.add($panel).on('keydown', function (e) {
			if (isEsc(e) && isOpen()) {
				e.preventDefault();
				close(true);
			}
		});

		// Close when keyboard focus moves somewhere other than the button or its panel.
		$btn.add($panel).on('focusout', function (e) {
			var next = e.relatedTarget;
			if (next && next !== $btn[0] && !$.contains($panel[0], next)) { close(false); }
		});

		// Choosing an option closed the panel before (the old click handler
		// sat on the whole .orderBtn box); keep that.
		$panel.on('click', 'a', function () { close(false); });
	}

	$(function () {
		markNewTabLinks(document);
		initSubmenus();
		initMobileMenu();
		initOrderToggle();
	});

	window.yafoMarkNewTabLinks = markNewTabLinks;
})(jQuery);
