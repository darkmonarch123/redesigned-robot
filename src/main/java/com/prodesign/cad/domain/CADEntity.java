package com.prodesign.cad.domain;

import lombok.*;
import java.util.UUID;

public sealed interface CADEntity permits CADEntity.Line, CADEntity.Rectangle, CADEntity.Circle,
                                          CADEntity.Arc, CADEntity.Dimension, CADEntity.Text,
                                          CADEntity.Polyline, CADEntity.Hatch {

    String id();
    long layerId();
    String lineColor();
    double lineWeight();
    String lineStyle();
    String fillColor();
    double transparency();

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    sealed class Line implements CADEntity permits PointLine, BoundLine {
        private final String id;
        private final long layerId;
        private final double x1, y1, x2, y2;
        private final String lineColor;
        private final double lineWeight;
        private final String lineStyle;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class PointLine extends Line {
        public PointLine(long layerId, double x1, double y1, double x2, double y2,
                         String lineColor, double lineWeight, String lineStyle) {
            super(UUID.randomUUID().toString(), layerId, x1, y1, x2, y2, lineColor, lineWeight, lineStyle);
        }
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class BoundLine extends Line {
        public BoundLine(long layerId, double x1, double y1, double x2, double y2,
                         String lineColor, double lineWeight, String lineStyle) {
            super(UUID.randomUUID().toString(), layerId, x1, y1, x2, y2, lineColor, lineWeight, lineStyle);
        }
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Rectangle implements CADEntity {
        private final String id;
        private final long layerId;
        private final double x, y, width, height;
        private final String lineColor;
        private final double lineWeight;
        private final String lineStyle;
        private final String fillColor;
        private final double transparency;
        private final double rotation;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Circle implements CADEntity {
        private final String id;
        private final long layerId;
        private final double centerX, centerY, radius;
        private final String lineColor;
        private final double lineWeight;
        private final String lineStyle;
        private final String fillColor;
        private final double transparency;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Arc implements CADEntity {
        private final String id;
        private final long layerId;
        private final double centerX, centerY, radius;
        private final double startAngle, endAngle;
        private final String lineColor;
        private final double lineWeight;
        private final String lineStyle;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Dimension implements CADEntity {
        private final String id;
        private final long layerId;
        private final double x1, y1, x2, y2;
        private final double textOffset;
        private final String dimensionType;
        private final String lineColor;
        private final double lineWeight;
        private final String textColor;
        private final double textSize;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Text implements CADEntity {
        private final String id;
        private final long layerId;
        private final double x, y;
        private final String content;
        private final String fontFamily;
        private final double fontSize;
        private final String textColor;
        private final double rotation;
        private final boolean bold;
        private final boolean italic;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Polyline implements CADEntity {
        private final String id;
        private final long layerId;
        private final double[][] points;
        private final String lineColor;
        private final double lineWeight;
        private final String lineStyle;
        private final boolean closed;
    }

    @Getter
    @AllArgsConstructor
    @EqualsAndHashCode
    final class Hatch implements CADEntity {
        private final String id;
        private final long layerId;
        private final double[][] boundary;
        private final String patternType;
        private final double patternScale;
        private final double patternAngle;
        private final String fillColor;
        private final double transparency;
    }

    static Rectangle createRectangle(long layerId, double x, double y, double width, double height) {
        return new Rectangle(
            UUID.randomUUID().toString(), layerId, x, y, width, height,
            "#047857", 0.5, "solid", null, 0.0, 0.0
        );
    }

    static Circle createCircle(long layerId, double cx, double cy, double radius) {
        return new Circle(
            UUID.randomUUID().toString(), layerId, cx, cy, radius,
            "#047857", 0.5, "solid", null, 0.0
        );
    }

    static Line createLine(long layerId, double x1, double y1, double x2, double y2) {
        return new PointLine(layerId, x1, y1, x2, y2, "#047857", 0.5, "solid");
    }

    static Text createText(long layerId, double x, double y, String content) {
        return new Text(
            UUID.randomUUID().toString(), layerId, x, y, content,
            "Inter", 12.0, "#1A1A2E", 0.0, false, false
        );
    }

    static Arc createArc(long layerId, double cx, double cy, double radius, double start, double end) {
        return new Arc(
            UUID.randomUUID().toString(), layerId, cx, cy, radius, start, end,
            "#047857", 0.5, "solid"
        );
    }

    static Dimension createDimension(long layerId, double x1, double y1, double x2, double y2, String type) {
        return new Dimension(
            UUID.randomUUID().toString(), layerId, x1, y1, x2, y2, 15.0, type,
            "#10b981", 0.35, "#1A1A2E", 10.0
        );
    }
}
