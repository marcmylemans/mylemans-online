# Adds width, height and lazy loading to the images inside a post, so the text doesn't
# jump while they load. Reads the size from the file itself; an image that already has a
# width or height, or that isn't in this repo, is left alone.
module ImageSizes
  CACHE = {}

  def self.size(path)
    CACHE[path] ||= (read(path) || :unknown)
  end

  def self.read(path)
    return nil unless File.file?(path)
    d = File.binread(path)
    if d.start_with?("\x89PNG".b)
      d[16, 8].unpack("N2")
    elsif d.start_with?("GIF8".b)
      d[6, 4].unpack("v2")
    elsif d[0, 4] == "RIFF" && d[8, 4] == "WEBP"
      webp(d)
    elsif d.start_with?("\xFF\xD8".b)
      jpeg(d)
    elsif path.end_with?(".svg")
      box = d[/<svg\b[^>]*\sviewBox="([^"]+)"/m, 1]
      box && box.split(/[\s,]+/).last(2).map { |n| n.to_f.round }
    end
  end

  def self.webp(d)
    case d[12, 4]
    when "VP8 " then d[26, 4].unpack("v2").map { |n| n & 0x3fff }
    when "VP8L"
      n = d[21, 4].unpack1("V")
      [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]
    when "VP8X"
      a = d[24, 6].bytes
      [a[0] + (a[1] << 8) + (a[2] << 16) + 1, a[3] + (a[4] << 8) + (a[5] << 16) + 1]
    end
  end

  def self.jpeg(d)
    i = 2
    while i < d.bytesize - 9
      return nil unless d.getbyte(i) == 0xFF
      marker = d.getbyte(i + 1)
      if marker == 0xFF
        i += 1
        next
      end
      if marker.between?(0xC0, 0xCF) && ![0xC4, 0xC8, 0xCC].include?(marker)
        h, w = d[i + 5, 4].unpack("n2")
        return sideways?(d) ? [h, w] : [w, h]
      end
      i += 2 + d[i + 2, 2].unpack1("n")
    end
    nil
  end

  # Phone photos are often stored on their side, with a note to turn them when shown.
  def self.sideways?(d)
    start = d[0, 65_536].index("Exif\0\0".b) or return false
    t = start + 6
    short, long = d[t, 2] == "II" ? %w[v V] : %w[n N]
    ifd = t + d[t + 4, 4].unpack1(long)
    d[ifd, 2].unpack1(short).times do |k|
      entry = ifd + 2 + k * 12
      return d[entry + 8, 2].unpack1(short).between?(5, 8) if d[entry, 2].unpack1(short) == 0x0112
    end
    false
  end

  def self.apply(html, site)
    base = site.config["baseurl"].to_s
    html.gsub(/<img\b[^>]*>/) do |tag|
      src = tag[/\ssrc="([^"]+)"/, 1]
      next tag if src.nil? || !src.start_with?("#{base}/") || src.start_with?("//")
      extra = +""
      extra << ' loading="lazy"' unless tag =~ /\sloading=/
      extra << ' decoding="async"' unless tag =~ /\sdecoding=/
      unless tag =~ /\s(width|height)=/
        w, h = size(File.join(site.source, src.delete_prefix(base).split(/[?#]/).first))
        extra << %( width="#{w}" height="#{h}") if w.is_a?(Integer) && w.positive? && h.positive?
      end
      tag.sub(/\s*\/?>\z/) { |close| extra + (close.include?("/") ? " />" : ">") }
    end
  end
end

# After the Markdown is turned into HTML, before the layout goes around it: only the
# images in the post itself, not the cover or the cards below it.
Jekyll::Hooks.register :posts, :post_convert do |post|
  post.content = ImageSizes.apply(post.content, post.site) if post.content&.include?("<img")
end
